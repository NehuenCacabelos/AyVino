using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Grapes.Repositories;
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

public class WineVintageServingTemperatureTests
{
    private readonly IWineVintageRepository _vintageRepo = Substitute.For<IWineVintageRepository>();
    private readonly IWineRepository _wineRepo = Substitute.For<IWineRepository>();
    private readonly IGrapeRepository _grapeRepo = Substitute.For<IGrapeRepository>();
    private readonly IWineryRepository _wineryRepo = Substitute.For<IWineryRepository>();
    private readonly ILocationRepository _locationRepo = Substitute.For<ILocationRepository>();
    private readonly WineVintageService _vintageService;
    private readonly WineService _wineService;

    public WineVintageServingTemperatureTests()
    {
        _vintageService = new WineVintageService(_vintageRepo, _wineRepo, _grapeRepo, _wineryRepo);
        _wineService = new WineService(_wineRepo, _wineryRepo, _locationRepo, _grapeRepo, _vintageRepo);

        _wineryRepo.ExistsByIdAsync(10, Arg.Any<CancellationToken>()).Returns(true);
        _wineryRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(new Winery
        {
            Id = 10,
            UserId = 1,
            Name = "Bodega Test",
            LocationId = 1,
            Status = WineryStatus.Approved,
            RegisterDate = DateTime.UtcNow
        });
        _wineRepo.GetByIdAsync(100, Arg.Any<CancellationToken>()).Returns(new Wine
        {
            Id = 100,
            WineryId = 10,
            Name = "Malbec Test",
            WineType = WineType.Red,
            SourceType = SourceType.Official
        });
        _vintageRepo.GetAllByWineIdAsync(100, Arg.Any<CancellationToken>()).Returns([]);
        _grapeRepo.ExistsByIdAsync(1, Arg.Any<CancellationToken>()).Returns(true);
    }

    [Fact]
    public async Task WineService_CreateAsync_MaxWithoutMin_ThrowsValidationException()
    {
        var dto = new CreateWineRequestDto(
            Name: "Malbec Test",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: null, ServingTemperatureMax: 18, Grapes: [new WineGrapeRequestDto(1, 100)]),
            WineryId: 10);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _wineService.CreateAsync(dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineService_CreateAsync_MaxLessThanMin_ThrowsValidationException()
    {
        var dto = new CreateWineRequestDto(
            Name: "Malbec Test",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: 18, ServingTemperatureMax: 16, Grapes: [new WineGrapeRequestDto(1, 100)]),
            WineryId: 10);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _wineService.CreateAsync(dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineService_CreateAsync_ValidRangeAndOnlyMin_PassesAndPersistsMax()
    {
        WineVintage? captured = null;
        _wineRepo.CreateWithFirstVintageAsync(
                Arg.Any<Wine>(),
                Arg.Do<WineVintage>(v => captured = v),
                Arg.Any<IEnumerable<WineGrape>>(),
                Arg.Any<bool>(),
                Arg.Any<CancellationToken>())
            .Returns(ci => ci.ArgAt<Wine>(0) with { Id = 100 });

        var dtoRange = new CreateWineRequestDto(
            Name: "Malbec Test",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: 16, ServingTemperatureMax: 18, Grapes: [new WineGrapeRequestDto(1, 100)]),
            WineryId: 10);

        await _wineService.CreateAsync(dtoRange, new Actor(1, AppRoles.Admin));
        Assert.NotNull(captured);
        Assert.Equal(16, captured!.ServingTemperature);
        Assert.Equal(18, captured.ServingTemperatureMax);

        var dtoSingle = new CreateWineRequestDto(
            Name: "Malbec Test",
            WineType: "Red",
            FirstVintage: new CreateWineVintageRequestDto(Year: 2023, ServingTemperature: 16, ServingTemperatureMax: null, Grapes: [new WineGrapeRequestDto(1, 100)]),
            WineryId: 10);

        await _wineService.CreateAsync(dtoSingle, new Actor(1, AppRoles.Admin));
        Assert.Equal(16, captured!.ServingTemperature);
        Assert.Null(captured.ServingTemperatureMax);
    }

    [Fact]
    public async Task WineVintageService_CreateAsync_MaxWithoutMin_ThrowsValidationException()
    {
        var dto = new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: null, ServingTemperatureMax: 18);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _vintageService.CreateAsync(100, dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineVintageService_CreateAsync_MaxLessThanMin_ThrowsValidationException()
    {
        var dto = new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: 18, ServingTemperatureMax: 16);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _vintageService.CreateAsync(100, dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineVintageService_CreateAsync_ValidRange_PersistsAndReturnsMax()
    {
        _vintageRepo.CreateAsync(Arg.Any<WineVintage>(), Arg.Any<IEnumerable<WineGrape>>(), Arg.Any<CancellationToken>())
            .Returns(ci => ci.ArgAt<WineVintage>(0) with { Id = 500 });

        var dto = new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: 14, ServingTemperatureMax: 16);
        var result = await _vintageService.CreateAsync(100, dto, new Actor(1, AppRoles.Admin));

        Assert.Equal(14, result.ServingTemperature);
        Assert.Equal(16, result.ServingTemperatureMax);
    }

    [Fact]
    public async Task WineVintageService_UpdateAsync_MaxWithoutMin_ThrowsValidationException()
    {
        var existing = new WineVintage
        {
            Id = 500,
            WineId = 100,
            Year = 2022,
            ApprovalStatus = ApprovalStatus.Approved,
            UploadedByUserId = 1,
            RegisterDate = DateTime.UtcNow
        };
        _vintageRepo.GetByIdAsync(500, Arg.Any<CancellationToken>()).Returns(existing);

        var dto = new UpdateWineVintageRequestDto(Year: 2022, ServingTemperature: null, ServingTemperatureMax: 18);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _vintageService.UpdateAsync(100, 500, dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineVintageService_UpdateAsync_MaxLessThanMin_ThrowsValidationException()
    {
        var existing = new WineVintage
        {
            Id = 500,
            WineId = 100,
            Year = 2022,
            ApprovalStatus = ApprovalStatus.Approved,
            UploadedByUserId = 1,
            RegisterDate = DateTime.UtcNow
        };
        _vintageRepo.GetByIdAsync(500, Arg.Any<CancellationToken>()).Returns(existing);

        var dto = new UpdateWineVintageRequestDto(Year: 2022, ServingTemperature: 18, ServingTemperatureMax: 15);

        await Assert.ThrowsAsync<ValidationException>(() =>
            _vintageService.UpdateAsync(100, 500, dto, new Actor(1, AppRoles.Admin)));
    }

    [Fact]
    public async Task WineVintageService_UpdateAsync_ValidRange_UpdatesMax()
    {
        var existing = new WineVintage
        {
            Id = 500,
            WineId = 100,
            Year = 2022,
            ServingTemperature = 14,
            ServingTemperatureMax = 16,
            ApprovalStatus = ApprovalStatus.Approved,
            UploadedByUserId = 1,
            RegisterDate = DateTime.UtcNow
        };
        WineVintage? updatedEntity = null;
        _vintageRepo.GetByIdAsync(500, Arg.Any<CancellationToken>()).Returns(existing, existing with { ServingTemperature = 15, ServingTemperatureMax = 17 });
        _vintageRepo.UpdateAsync(Arg.Do<WineVintage>(v => updatedEntity = v), Arg.Any<IEnumerable<WineGrape>>(), Arg.Any<CancellationToken>())
            .Returns(true);
        _vintageRepo.GetGrapesByVintageIdAsync(500, Arg.Any<CancellationToken>()).Returns([]);

        var dto = new UpdateWineVintageRequestDto(Year: 2022, ServingTemperature: 15, ServingTemperatureMax: 17);
        var result = await _vintageService.UpdateAsync(100, 500, dto, new Actor(1, AppRoles.Admin));

        Assert.NotNull(updatedEntity);
        Assert.Equal(15, updatedEntity!.ServingTemperature);
        Assert.Equal(17, updatedEntity.ServingTemperatureMax);
        Assert.Equal(15, result.ServingTemperature);
        Assert.Equal(17, result.ServingTemperatureMax);
    }

    [Fact]
    public void MappingExtensions_MapServingTemperatureMax_InBothDirections()
    {
        var createDto = new CreateWineVintageRequestDto(Year: 2022, ServingTemperature: 8, ServingTemperatureMax: 10);
        var entityFromCreate = createDto.ToEntity(1, 100, ApprovalStatus.Approved);
        Assert.Equal(8, entityFromCreate.ServingTemperature);
        Assert.Equal(10, entityFromCreate.ServingTemperatureMax);

        var updateDto = new UpdateWineVintageRequestDto(Year: 2022, ServingTemperature: 10, ServingTemperatureMax: 12);
        var entityFromUpdate = updateDto.ToEntity(500, 100);
        Assert.Equal(10, entityFromUpdate.ServingTemperature);
        Assert.Equal(12, entityFromUpdate.ServingTemperatureMax);

        var response = entityFromUpdate.ToResponseDto([]);
        Assert.Equal(10, response.ServingTemperature);
        Assert.Equal(12, response.ServingTemperatureMax);
    }
}
