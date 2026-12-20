using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Grapes.Models;
using AyVino.Api.Features.Grapes.Repositories;
using AyVino.Api.Features.Locations.Models;
using AyVino.Api.Features.Locations.Repositories;
using AyVino.Api.Features.Wineries.Enums;
using AyVino.Api.Features.Wineries.Models;
using AyVino.Api.Features.Wineries.Repositories;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Models;
using AyVino.Api.Features.Wines.Repositories;
using AyVino.Api.Features.Wines.Services;
using NSubstitute;

namespace AyVino.UnitTests;

public class WineServiceTests
{
    [Fact]
    public async Task CreateAsync_ValidRequest_MapsToDomainEntitiesAndInvokesRepository()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var fakeLocationRepo = new FakeLocationRepository { ExistingLocationId = 1 };
        var fakeGrapeRepo = new FakeGrapeRepository { ExistingGrapeId = 5 };

        var service = new WineService(fakeWineRepo, fakeWineryRepo, fakeLocationRepo, fakeGrapeRepo);

        var vintageDto = new CreateWineVintageRequestDto(
            Year: 2021,
            AlcoholContent: 14.2m,
            ServingTemperature: 16,
            AgingAdvice: "Beber antes de 2028",
            Grapes: [new WineGrapeRequestDto(GrapeId: 5, Percentage: 100)]
        );

        var wineDto = new CreateWineRequestDto(
            WineryId: 10,
            WineryNameText: null,
            Name: "Gran Reserva Malbec",
            Description: "Corte selecto de altura",
            WineType: "Red",
            LocationId: 1,
            FirstVintage: vintageDto
        );

        // Act
        var result = await service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin));

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Gran Reserva Malbec", result.Name);
        Assert.Equal(SourceType.Official.ToString(), result.SourceType);

        Assert.NotNull(fakeWineRepo.CapturedCreatedWine);
        Assert.Equal("Gran Reserva Malbec", fakeWineRepo.CapturedCreatedWine.Name);
        Assert.Equal(WineType.Red, fakeWineRepo.CapturedCreatedWine.WineType);
        Assert.Equal(SourceType.Official, fakeWineRepo.CapturedCreatedWine.SourceType);

        Assert.NotNull(fakeWineRepo.CapturedFirstVintage);
        Assert.Equal(2021, fakeWineRepo.CapturedFirstVintage.Year);
        Assert.Equal(14.2m, fakeWineRepo.CapturedFirstVintage.AlcoholContent);
        Assert.Equal(1, fakeWineRepo.CapturedFirstVintage.UploadedByUserId);

        Assert.NotNull(fakeWineRepo.CapturedGrapes);
        Assert.Single(fakeWineRepo.CapturedGrapes);
        Assert.Equal(5, fakeWineRepo.CapturedGrapes[0].GrapeId);
        Assert.Equal(100, fakeWineRepo.CapturedGrapes[0].Percentage);
    }

    [Fact]
    public async Task CreateAsync_SetsUploadedByUserIdFromParameter()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var fakeLocationRepo = new FakeLocationRepository { ExistingLocationId = 1 };
        var fakeGrapeRepo = new FakeGrapeRepository { ExistingGrapeId = 5 };

        var service = new WineService(fakeWineRepo, fakeWineryRepo, fakeLocationRepo, fakeGrapeRepo);

        var wineDto = new CreateWineRequestDto(
            WineryId: 10,
            WineryNameText: null,
            Name: "Test Wine",
            Description: null,
            WineType: "Red",
            LocationId: 1,
            FirstVintage: new CreateWineVintageRequestDto(Year: 2020, Grapes: [new WineGrapeRequestDto(GrapeId: 5, Percentage: 100)])
        );
        const int expectedUserId = 42;

        // Act
        await service.CreateAsync(wineDto, new Actor(expectedUserId, AppRoles.Admin));

        // Assert
        Assert.NotNull(fakeWineRepo.CapturedFirstVintage);
        Assert.Equal(expectedUserId, fakeWineRepo.CapturedFirstVintage.UploadedByUserId);
    }

    [Fact]
    public async Task CreateAsync_WineryDoesNotExist_ThrowsValidationException()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = null };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository());

        var wineDto = new CreateWineRequestDto(
            WineryId: 999,
            WineryNameText: null,
            Name: "Test Wine",
            Description: null,
            WineType: "Red",
            LocationId: null,
            FirstVintage: new CreateWineVintageRequestDto(Year: 2020)
        );

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
        Assert.Contains("Winery with ID 999 does not exist", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_LocationDoesNotExist_ThrowsValidationException()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 1 };
        var fakeLocationRepo = new FakeLocationRepository { ExistingLocationId = null };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, fakeLocationRepo, new FakeGrapeRepository());

        var wineDto = new CreateWineRequestDto(
            WineryId: 1,
            WineryNameText: null,
            Name: "Test Wine",
            Description: null,
            WineType: "Red",
            LocationId: 999,
            FirstVintage: new CreateWineVintageRequestDto(Year: 2020)
        );

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
        Assert.Contains("Location with ID 999 does not exist", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_InvalidWineType_ThrowsValidationException()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository();
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var wineDto = new CreateWineRequestDto(
            WineryId: null,
            WineryNameText: "Comunidad",
            Name: "Vino Raro",
            Description: null,
            WineType: "BeerType",
            LocationId: null,
            FirstVintage: new CreateWineVintageRequestDto(Year: 2020)
        );

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
        Assert.Contains("Invalid wine type", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_OfficialWine_WithoutYear_ThrowsValidationException()
    {
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository { ExistingGrapeId = 5 });

        var wineDto = new CreateWineRequestDto(
            Name: "Malbec Sin Año",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(
                Year: null,
                Grapes: [new WineGrapeRequestDto(GrapeId: 5, Percentage: 100)]),
            WineryId: 10
        );

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
    }

    [Theory]
    [InlineData(1700)]
    [InlineData(2200)]
    public async Task CreateAsync_OfficialWine_YearOutOfRange_ThrowsValidationException(int invalidYear)
    {
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository { ExistingGrapeId = 5 });

        var wineDto = new CreateWineRequestDto(
            Name: "Malbec Año Inválido",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(
                Year: invalidYear,
                Grapes: [new WineGrapeRequestDto(GrapeId: 5, Percentage: 100)]),
            WineryId: 10
        );

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task CreateAsync_OfficialWine_WithoutGrapes_ThrowsValidationException()
    {
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository { ExistingGrapeId = 5 });

        var dtoNullGrapes = new CreateWineRequestDto(
            Name: "Malbec Sin Uva",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(Year: 2021, Grapes: null),
            WineryId: 10
        );
        var dtoEmptyGrapes = dtoNullGrapes with
        {
            FirstVintage = new CreateWineVintageRequestDto(Year: 2021, Grapes: [])
        };

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(dtoNullGrapes, new Actor(1, AppRoles.Admin)));
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(dtoEmptyGrapes, new Actor(1, AppRoles.Admin)));
    }

    [Theory]
    [InlineData(60)]
    [InlineData(120)]
    public async Task CreateAsync_OfficialWine_GrapePercentageSumNot100_ThrowsValidationException(decimal percentage)
    {
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var fakeGrapeRepo = new FakeGrapeRepository { ExistingGrapeIds = [5, 6] };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), fakeGrapeRepo);

        var wineDto = new CreateWineRequestDto(
            Name: "Corte Incorrecto",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(
                Year: 2021,
                Grapes: [new WineGrapeRequestDto(GrapeId: 5, Percentage: percentage)]),
            WineryId: 10
        );

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task CreateAsync_OfficialWine_MultipleGrapesSumming100_Succeeds()
    {
        var fakeWineRepo = new FakeWineRepository();
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var fakeGrapeRepo = new FakeGrapeRepository { ExistingGrapeIds = [5, 6, 7] };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), fakeGrapeRepo);

        var wineDto = new CreateWineRequestDto(
            Name: "Gran Corte Tres Cepas",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(
                Year: 2021,
                Grapes:
                [
                    new WineGrapeRequestDto(GrapeId: 5, Percentage: 33.33m),
                    new WineGrapeRequestDto(GrapeId: 6, Percentage: 33.33m),
                    new WineGrapeRequestDto(GrapeId: 7, Percentage: 33.34m)
                ]),
            WineryId: 10
        );

        var result = await service.CreateAsync(wineDto, new Actor(1, AppRoles.Admin));

        Assert.NotNull(result);
        Assert.Equal("Gran Corte Tres Cepas", result.Name);
        Assert.Equal(3, fakeWineRepo.CapturedGrapes?.Count);
    }

    [Fact]
    public async Task CreateAsync_CommunityWine_WithoutYearOrGrapes_Succeeds()
    {
        var fakeWineRepo = new FakeWineRepository();
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var wineDto = new CreateWineRequestDto(
            Name: "Vino Artesanal de Barrio",
            WineType: "Red",
            WineryId: null,
            WineryNameText: "Productor Local",
            FirstVintage: new CreateWineVintageRequestDto(Year: null, Grapes: null)
        );

        var result = await service.CreateAsync(wineDto, new Actor(7, AppRoles.User));

        Assert.NotNull(result);
        Assert.Equal(SourceType.Community.ToString(), result.SourceType);
        Assert.Null(fakeWineRepo.CapturedFirstVintage?.Year);
        Assert.Empty(fakeWineRepo.CapturedGrapes ?? []);
    }

    [Fact]
    public async Task UpdateAsync_WineExists_MapsToEntityAndReturnsUpdatedResponseDto()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine
            {
                Id = 1,
                Name = "Original Name",
                WineType = WineType.Red,
                SourceType = SourceType.Official
            }
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var updateDto = new UpdateWineRequestDto(
            WineryId: null,
            WineryNameText: "Comunidad",
            Name: "Updated Wine Name",
            Description: "New notes",
            WineType: "White",
            LocationId: null
        );

        // Act
        var result = await service.UpdateAsync(1, updateDto, new Actor(1, AppRoles.Admin));

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Updated Wine Name", result.Name);
        Assert.NotNull(fakeWineRepo.CapturedUpdatedWine);
        Assert.Equal(1, fakeWineRepo.CapturedUpdatedWine.Id);
        Assert.Equal(WineType.White, fakeWineRepo.CapturedUpdatedWine.WineType);
    }

    [Fact]
    public async Task UpdateAsync_WineNotFound_ThrowsNotFoundException()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository { ExistingWine = null };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var updateDto = new UpdateWineRequestDto(Name: "Any", WineType: "Red");

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.UpdateAsync(999, updateDto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task UpdateAsync_AdminAssignsWineryToCommunityWine_UpdatesWineryIdAndPromotesToOfficial()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine
            {
                Id = 5,
                Name = "Malbec de Garaje",
                WineType = WineType.Red,
                WineryId = null,
                WineryNameText = "Bodega Artesanal",
                SourceType = SourceType.Community
            }
        };
        var fakeWineryRepo = new FakeWineryRepository { ExistingWineryId = 10 };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository());

        var updateDto = new UpdateWineRequestDto(
            Name: "Malbec de Garaje",
            WineType: "Red",
            WineryId: 10,
            WineryNameText: null,
            Description: "Asignado a bodega oficial"
        );

        // Act
        var result = await service.UpdateAsync(5, updateDto, new Actor(1, AppRoles.Admin));

        // Assert
        Assert.NotNull(fakeWineRepo.CapturedUpdatedWine);
        Assert.Equal(10, fakeWineRepo.CapturedUpdatedWine.WineryId);
        Assert.Null(fakeWineRepo.CapturedUpdatedWine.WineryNameText);
        Assert.Equal(SourceType.Official, fakeWineRepo.CapturedUpdatedWine.SourceType);
        Assert.Equal("Official", result.SourceType);
    }

    [Fact]
    public async Task GetByIdAsync_WineExists_ReturnsResponseDto()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 7, Name = "Rutini Cabernet", WineType = WineType.Red }
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        // Act
        var result = await service.GetByIdAsync(7);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(7, result.Id);
        Assert.Equal("Rutini Cabernet", result.Name);
    }

    [Fact]
    public async Task GetByIdAsync_WineNotFound_ThrowsNotFoundException()
    {
        // Arrange
        var fakeWineRepo = new FakeWineRepository { ExistingWine = null };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByIdAsync(999));
    }

    [Fact]
    public async Task DeleteAsync_WineNotFound_ThrowsNotFoundException()
    {
        var fakeWineRepo = new FakeWineRepository { ExistingWine = null };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        await Assert.ThrowsAsync<NotFoundException>(() => service.DeleteAsync(999, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task DeleteAsync_WineWithUserHistory_ThrowsConflictException_WithExactCountsAndFusionAdvice()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Con Historial" },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 3, UserWineCount: 5, CellarItemCount: 1)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(42, new Actor(1, AppRoles.Admin)));
        Assert.Contains("historial de usuarios (reseñas: 3, marcas: 5, cava: 1)", ex.Message);
        Assert.Contains("Si es un duplicado, usá la fusión.", ex.Message);
    }

    [Fact]
    public async Task DeleteAsync_WineWithDuplicatesPointingToIt_ThrowsConflictException()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Principal" },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 2, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(42, new Actor(1, AppRoles.Admin)));
        Assert.Contains("vinos duplicados apuntándole (2)", ex.Message);
        Assert.Contains("Si es un duplicado, usá la fusión.", ex.Message);
    }

    [Fact]
    public async Task DeleteAsync_WineWithoutHistory_SucceedsAndCallsDelete()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Limpio" },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        await service.DeleteAsync(42, new Actor(1, AppRoles.Admin));

        Assert.Null(fakeWineRepo.ExistingWine);
    }

    [Theory]
    [InlineData("", "Catena")]
    [InlineData("Malbec", "")]
    [InlineData("   ", "   ")]
    [InlineData(null, "Catena")]
    public async Task CheckDuplicateAsync_EmptyInput_ReturnsHasMatchFalse(string? name, string? winery)
    {
        var service = new WineService(new FakeWineRepository(), new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var result = await service.CheckDuplicateAsync(name, winery);

        Assert.False(result.HasMatch);
        Assert.Null(result.MatchedWine);
        Assert.Empty(result.ExistingYears);
    }

    [Fact]
    public async Task CheckDuplicateAsync_CandidateFound_ReturnsMatchAndVintages()
    {
        var matched = new Wine
        {
            Id = 15,
            Name = "DV Catena Malbec",
            WineryNameText = "Catena Zapata",
            WineType = WineType.Red,
            SourceType = SourceType.Official
        };
        var fakeWineRepo = new FakeWineRepository { DuplicateCandidateResult = matched };
        var vintageRepo = Substitute.For<IWineVintageRepository>();
        vintageRepo.GetAllByWineIdAsync(15, Arg.Any<CancellationToken>())
            .Returns(new[]
            {
                new WineVintage { Id = 1, WineId = 15, Year = 2019 },
                new WineVintage { Id = 2, WineId = 15, Year = 2020 },
                new WineVintage { Id = 3, WineId = 15, Year = 2020 }, // duplicate year check
            });

        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository(), vintageRepo);

        var result = await service.CheckDuplicateAsync("DV Catena", "Catena");

        Assert.True(result.HasMatch);
        Assert.NotNull(result.MatchedWine);
        Assert.Equal(15, result.MatchedWine.Id);
        Assert.Equal(new[] { 2020, 2019 }, result.ExistingYears);
    }

    [Fact]
    public async Task CheckDuplicateAsync_WithWineTypeAndGrape_PassesFiltersToRepository()
    {
        var matched = new Wine
        {
            Id = 20,
            Name = "Santa Julia",
            WineryNameText = "Santa Julia",
            WineType = WineType.Red,
            SourceType = SourceType.Official
        };
        var fakeWineRepo = new FakeWineRepository { DuplicateCandidateResult = matched };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        var result = await service.CheckDuplicateAsync("Santa Julia", "Santa Julia", "Red", mainGrapeId: 1);

        Assert.True(result.HasMatch);
        Assert.Equal(WineType.Red, fakeWineRepo.LastDuplicateWineTypeFilter);
        Assert.Equal(1, fakeWineRepo.LastDuplicateMainGrapeIdFilter);
    }

    [Fact]
    public async Task CheckDuplicateAsync_InvalidWineType_ThrowsValidationException()
    {
        var service = new WineService(new FakeWineRepository(), new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CheckDuplicateAsync("Santa Julia", "Santa Julia", "NotAType", mainGrapeId: 1));
    }

    [Fact]
    public async Task DeleteAsync_DuplicateWineWithoutHistory_SucceedsAndCallsDelete()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 88, Name = "Vino Duplicado", DuplicateOfWineId = 42 },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());

        await service.DeleteAsync(88, new Actor(1, AppRoles.Admin));

        Assert.Null(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task DeleteAsync_Owner_WineWithoutHistory_SucceedsAndCallsDelete()
    {
        var winery = new Winery { Id = 10, UserId = 5, Status = WineryStatus.Approved };
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Propio", WineryId = 10 },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var fakeWineryRepo = new FakeWineryRepository { ExistingWinery = winery };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository());
        var ownerActor = new Actor(5, AppRoles.Winery);

        await service.DeleteAsync(42, ownerActor);

        Assert.Null(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task DeleteAsync_OtherWinery_ThrowsForbiddenException()
    {
        var winery = new Winery { Id = 10, UserId = 5, Status = WineryStatus.Approved };
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Ajeno", WineryId = 10 },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var fakeWineryRepo = new FakeWineryRepository { ExistingWinery = winery };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository());
        var otherActor = new Actor(99, AppRoles.Winery);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => service.DeleteAsync(42, otherActor));
        Assert.Equal("No tenés permiso para eliminar este vino.", ex.Message);
        Assert.NotNull(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task DeleteAsync_CommunityWine_ByNonAdmin_ThrowsForbiddenException()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Comunitario", WineryId = null },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());
        var userActor = new Actor(5, AppRoles.User);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() => service.DeleteAsync(42, userActor));
        Assert.Equal("No tenés permiso para eliminar este vino.", ex.Message);
        Assert.NotNull(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task DeleteAsync_Owner_WineWithHistory_ThrowsConflictException()
    {
        var winery = new Winery { Id = 10, UserId = 5, Status = WineryStatus.Approved };
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Propio Con Historial", WineryId = 10 },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 2, UserWineCount: 0, CellarItemCount: 1)
        };
        var fakeWineryRepo = new FakeWineryRepository { ExistingWinery = winery };
        var service = new WineService(fakeWineRepo, fakeWineryRepo, new FakeLocationRepository(), new FakeGrapeRepository());
        var ownerActor = new Actor(5, AppRoles.Winery);

        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(42, ownerActor));
        Assert.Contains("historial de usuarios (reseñas: 2, marcas: 0, cava: 1)", ex.Message);
        Assert.NotNull(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task DeleteAsync_Admin_CanDeleteCommunityWine()
    {
        var fakeWineRepo = new FakeWineRepository
        {
            ExistingWine = new Wine { Id = 42, Name = "Vino Comunitario", WineryId = null },
            UsageCountsResult = new WineUsageCounts(DuplicateWinesCount: 0, ReviewCount: 0, UserWineCount: 0, CellarItemCount: 0)
        };
        var service = new WineService(fakeWineRepo, new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());
        var adminActor = new Actor(1, AppRoles.Admin);

        await service.DeleteAsync(42, adminActor);

        Assert.Null(fakeWineRepo.ExistingWine);
    }

    [Fact]
    public async Task SearchCatalogAsync_InvalidPageSize_ThrowsValidationException()
    {
        var service = new WineService(new FakeWineRepository(), new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());
        await Assert.ThrowsAsync<ValidationException>(() => service.SearchCatalogAsync("Malbec", null, null, null, null, 1, 0));
    }

    [Fact]
    public async Task SearchCatalogAsync_InvalidWineType_ThrowsValidationException()
    {
        var service = new WineService(new FakeWineRepository(), new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());
        await Assert.ThrowsAsync<ValidationException>(() => service.SearchCatalogAsync("Malbec", null, null, null, "Inexistente", 1, 10));
    }

    [Fact]
    public async Task SearchCatalogAsync_ValidRequest_Succeeds()
    {
        var service = new WineService(new FakeWineRepository(), new FakeWineryRepository(), new FakeLocationRepository(), new FakeGrapeRepository());
        var result = await service.SearchCatalogAsync("Catena", null, null, 2020, "Red", 1, 10);
        Assert.NotNull(result);
    }

    #region Fakes

    private sealed class FakeWineRepository : IWineRepository
    {
        public Wine? ExistingWine { get; set; }
        public Wine? CapturedCreatedWine { get; private set; }
        public WineVintage? CapturedFirstVintage { get; private set; }
        public List<WineGrape>? CapturedGrapes { get; private set; }
        public bool? CapturedConfirmNewLabel { get; private set; }
        public Wine? CapturedUpdatedWine { get; private set; }

        public Task<Wine?> GetByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingWine?.Id == id ? ExistingWine : null);

        public Task<Wine?> GetVisibleByIdAsync(int id, int? currentUserId, bool isAdmin, CancellationToken ct = default) =>
            GetByIdAsync(id, ct);

        public Task<IEnumerable<Wine>> GetByIdsAsync(IEnumerable<int> ids, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Wine>>(ExistingWine is not null && ids.Contains(ExistingWine.Id) ? [ExistingWine] : []);

        public Task<IEnumerable<Wine>> GetAllAsync(int pageNumber, int pageSize, int? wineryId = null, int? grapeId = null, int? yearFrom = null, int? yearTo = null, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Wine>>([]);

        public Task<Wine> CreateWithFirstVintageAsync(Wine wine, WineVintage firstVintage, IEnumerable<WineGrape> grapes, bool confirmNewLabel = false, CancellationToken ct = default)
        {
            CapturedCreatedWine = wine;
            CapturedFirstVintage = firstVintage;
            CapturedGrapes = grapes.ToList();
            CapturedConfirmNewLabel = confirmNewLabel;
            var created = wine with { Id = 100 };
            ExistingWine = created;
            return Task.FromResult(created);
        }

        public Task<bool> UpdateAsync(Wine wine, CancellationToken ct = default)
        {
            CapturedUpdatedWine = wine;
            if (ExistingWine?.Id == wine.Id)
            {
                ExistingWine = wine;
                return Task.FromResult(true);
            }
            return Task.FromResult(false);
        }

        public Task<bool> DeleteAsync(int id, CancellationToken ct = default)
        {
            if (ExistingWine?.Id == id)
            {
                ExistingWine = null;
                return Task.FromResult(true);
            }
            return Task.FromResult(false);
        }

        public Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingWine?.Id == id);

        public Task<IEnumerable<Wine>> GetUnclaimedByNameLikeAsync(string nameFragment, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Wine>>([]);

        public Task<int> ClaimWinesAsync(int wineryId, IEnumerable<int> wineIds, CancellationToken ct = default) =>
            Task.FromResult(wineIds.Count());

        public Wine? DuplicateCandidateResult { get; set; }
        public WineType? LastDuplicateWineTypeFilter { get; private set; }
        public int? LastDuplicateMainGrapeIdFilter { get; private set; }

        public Task<Wine?> FindDuplicateCandidateAsync(string name, string winery, CancellationToken ct = default) =>
            Task.FromResult(DuplicateCandidateResult);

        public Task<Wine?> FindDuplicateCandidateAsync(string name, string winery, WineType? wineType, int? mainGrapeId = null, CancellationToken ct = default)
        {
            LastDuplicateWineTypeFilter = wineType;
            LastDuplicateMainGrapeIdFilter = mainGrapeId;
            return Task.FromResult(DuplicateCandidateResult);
        }

        public Task<IEnumerable<Wine>> SearchAsync(string? name, string? winery, int? year, WineType? wineType, int pageNumber, int pageSize, CancellationToken ct = default) => Task.FromResult<IEnumerable<Wine>>([]);

        public Task<IEnumerable<CatalogWineItemDto>> SearchCatalogAsync(string? search, string? name, string? winery, int? year, WineType? wineType, int pageNumber, int pageSize, int? currentUserId, bool isAdmin, int? grapeId = null, int? stateId = null, int? wineryId = null, CancellationToken ct = default) => Task.FromResult<IEnumerable<CatalogWineItemDto>>([]);

        public Task<MergeWinesResultDto> MergeWinesAsync(int targetId, int duplicateId, CancellationToken ct = default) =>
            Task.FromResult(new MergeWinesResultDto(targetId, duplicateId, 0, 0, 0, 0, 0));

        public WineUsageCounts UsageCountsResult { get; set; } = new(0, 0, 0, 0);
        public Task<WineUsageCounts> GetUsageCountsAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(UsageCountsResult);
    }

    private sealed class FakeWineryRepository : IWineryRepository
    {
        public int? ExistingWineryId { get; set; }
        public Winery? ExistingWinery { get; set; }

        public Task<Winery?> GetByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingWinery?.Id == id ? ExistingWinery : null);

        public Task<Winery?> GetByUserIdAsync(int userId, CancellationToken ct = default) =>
            Task.FromResult<Winery?>(null);

        public Task<IEnumerable<Winery>> GetAllAsync(int pageNumber, int pageSize, int? status = null, int? locationId = null, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Winery>>([]);

        public Task<Winery> CreateAsync(Winery winery, CancellationToken ct = default) =>
            throw new NotImplementedException();

        public Task<bool> UpdateAsync(Winery winery, CancellationToken ct = default) =>
            Task.FromResult(true);

        public Task<bool> DeleteAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(true);

        public Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingWineryId == id);

        public Task<bool> UpdateStatusAsync(int id, int status, CancellationToken ct = default) =>
            Task.FromResult(true);
    }

    private sealed class FakeLocationRepository : ILocationRepository
    {
        public int? ExistingLocationId { get; set; }

        public Task<Location?> GetByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult<Location?>(null);

        public Task<Location?> GetByCityIdAsync(int cityId, CancellationToken ct = default) =>
            Task.FromResult<Location?>(null);

        public Task<int> CreateAsync(Location location, CancellationToken ct = default) =>
            Task.FromResult(1);

        public Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingLocationId == id);

        public Task<IEnumerable<Location>> GetAllAsync(int pageNumber, int pageSize, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Location>>([]);
    }

    private sealed class FakeGrapeRepository : IGrapeRepository
    {
        public int? ExistingGrapeId { get; set; }
        public HashSet<int> ExistingGrapeIds { get; init; } = [];

        public Task<Grape?> GetByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult<Grape?>(null);

        public Task<IEnumerable<Grape>> GetAllAsync(int pageNumber, int pageSize, int? colorType = null, CancellationToken ct = default) =>
            Task.FromResult<IEnumerable<Grape>>([]);

        public Task<int> CreateAsync(Grape grape, CancellationToken ct = default) =>
            Task.FromResult(1);

        public Task<bool> UpdateAsync(Grape grape, CancellationToken ct = default) =>
            Task.FromResult(true);

        public Task<bool> DeleteAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(true);

        public Task<bool> ExistsByIdAsync(int id, CancellationToken ct = default) =>
            Task.FromResult(ExistingGrapeId == id || ExistingGrapeIds.Contains(id));
    }

    #endregion
}
