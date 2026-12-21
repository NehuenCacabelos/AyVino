using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Security;
using AyVino.Api.Common.Security.Hashing;
using AyVino.Api.Common.Security.Jwt;
using AyVino.Api.Common.Text;
using AyVino.Api.Features.Grapes.Repositories;
using AyVino.Api.Features.Locations.Repositories;
using AyVino.Api.Features.Locations.Services;
using AyVino.Api.Features.Users.DTOs;
using AyVino.Api.Features.Users.Models;
using AyVino.Api.Features.Users.Repositories;
using AyVino.Api.Features.Users.Services;
using AyVino.Api.Features.Wineries.DTOs;
using AyVino.Api.Features.Wineries.Enums;
using AyVino.Api.Features.Wineries.Models;
using AyVino.Api.Features.Wineries.Repositories;
using AyVino.Api.Features.Wineries.Services;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Models;
using AyVino.Api.Features.Wines.Repositories;
using AyVino.Api.Features.Wines.Services;
using NSubstitute;

namespace AyVino.UnitTests;

public class TextNormalizerTests
{
    [Theory]
    [InlineData("juan perez", "Juan Perez")]
    [InlineData("JUAN PEREZ", "Juan Perez")]
    [InlineData("jUaN   pErEz", "Juan Perez")]
    [InlineData("  bodega  catena zapata  ", "Bodega Catena Zapata")]
    [InlineData("rutini", "Rutini")]
    [InlineData("CAÑÓN DEL ATUEL", "Cañón Del Atuel")]
    [InlineData("ñandú gran reserva", "Ñandú Gran Reserva")]
    [InlineData("d.v. catena", "D.V. Catena")]
    [InlineData("saint-émilion", "Saint-Émilion")]
    [InlineData("1ra zona", "1ra Zona")]
    [InlineData("luján de cuyo", "Luján De Cuyo")]
    public void ToTitleCase_NormalizesEveryWordFirstLetterUpperRestLower(string input, string expected)
    {
        var result = TextNormalizer.ToTitleCase(input);
        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ToTitleCase_NullOrWhitespace_ReturnsEmpty(string? input)
    {
        Assert.Equal(string.Empty, TextNormalizer.ToTitleCase(input));
        Assert.Null(TextNormalizer.ToTitleCaseOrNull(input));
    }

    [Fact]
    public async Task UserService_RegisterAsync_NormalizesUsernameToTitleCase()
    {
        var userRepo = Substitute.For<IUserRepository>();
        userRepo.ExistsByEmailAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        userRepo.ExistsByUsernameAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        userRepo.CreateUserWithCredentialsAsync(Arg.Any<User>(), Arg.Any<UserCredential>(), Arg.Any<CancellationToken>()).Returns(42);

        var service = new UserService(userRepo, new PasswordHasher());
        var dto = new CreateUserRequestDto("  jUaN   pErEz ", "juan@ayvino.com", "Password123!");

        var result = await service.RegisterAsync(dto);

        Assert.Equal("Juan Perez", result.Username);
        await userRepo.Received(1).CreateUserWithCredentialsAsync(
            Arg.Is<User>(u => u.Username == "Juan Perez"),
            Arg.Any<UserCredential>(),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task UserService_UpdateProfileAsync_NormalizesUsernameToTitleCase()
    {
        var userRepo = Substitute.For<IUserRepository>();
        userRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(new User
        {
            Id = 10,
            Username = "Juan Perez",
            Email = "juan@ayvino.com",
            Role = AppRoles.User,
            IsActive = true
        });
        userRepo.ExistsByUsernameAsync("Maria Gomez", Arg.Any<CancellationToken>()).Returns(false);
        userRepo.UpdateProfileAsync(10, "Maria Gomez", Arg.Any<string?>(), Arg.Any<CancellationToken>()).Returns(true);

        var service = new UserService(userRepo, new PasswordHasher());
        var result = await service.UpdateProfileAsync(10, new UpdateUserProfileRequestDto("MARIA gomez", null));

        Assert.Equal("Maria Gomez", result.Username);
        await userRepo.Received(1).UpdateProfileAsync(10, "Maria Gomez", null, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task WineryService_CreateUpdateAndRegister_NormalizesWineryNameToTitleCase()
    {
        var wineryRepo = Substitute.For<IWineryRepository>();
        var locationRepo = Substitute.For<ILocationRepository>();
        var cityRepo = Substitute.For<ICityRepository>();
        var georefClient = Substitute.For<IGeorefClient>();
        var userService = Substitute.For<IUserService>();
        var jwtGenerator = Substitute.For<IJwtTokenGenerator>();

        locationRepo.ExistsByIdAsync(1, Arg.Any<CancellationToken>()).Returns(true);
        wineryRepo.CreateAsync(Arg.Any<Winery>(), Arg.Any<CancellationToken>())
            .Returns(ci => ci.Arg<Winery>() with { Id = 7 });
        wineryRepo.GetByIdAsync(7, Arg.Any<CancellationToken>())
            .Returns(
                new Winery { Id = 7, Name = "Bodega Norton", LocationId = 1, UserId = 99, Status = WineryStatus.Approved },
                new Winery { Id = 7, Name = "Bodega Norton", LocationId = 1, UserId = 99, Status = WineryStatus.Approved },
                new Winery { Id = 7, Name = "Bodega Los Andes", LocationId = 1, UserId = 99, Status = WineryStatus.Approved },
                new Winery { Id = 7, Name = "Finca La Linda", LocationId = 1, UserId = 99, Status = WineryStatus.Pending });
        wineryRepo.UpdateAsync(Arg.Any<Winery>(), Arg.Any<CancellationToken>()).Returns(true);

        userService.RegisterAsync(Arg.Any<CreateUserRequestDto>(), Arg.Any<CancellationToken>())
            .Returns(new UserResponseDto(99, "Finca La Linda", "finca@ayvino.com", AppRoles.Winery, DateTime.UtcNow, true, null, null));
        jwtGenerator.GenerateToken(Arg.Any<User>()).Returns(("token", DateTime.UtcNow.AddHours(1)));

        var service = new WineryService(wineryRepo, locationRepo, cityRepo, georefClient, userService, jwtGenerator);

        var created = await service.CreateAsync(new CreateWineryRequestDto("bOdEgA  NORTON", LocationId: 1));
        Assert.Equal("Bodega Norton", created.Name);

        var updated = await service.UpdateAsync(7, new UpdateWineryRequestDto("bodega los ANDES", LocationId: 1), new Actor(99, AppRoles.Winery));
        Assert.Equal("Bodega Los Andes", updated.Name);

        var registered = await service.RegisterWineryAsync(new RegisterWineryRequestDto("finca la linda", "finca@ayvino.com", "Password123!", "FINCA la linda", LocationId: 1));
        Assert.Equal("Finca La Linda", registered.Winery.Name);

        await wineryRepo.Received(1).UpdateAsync(Arg.Is<Winery>(w => w.Name == "Bodega Los Andes"), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task WineService_CreateAndUpdate_NormalizesWineNameAndWineryNameTextToTitleCase()
    {
        var wineRepo = Substitute.For<IWineRepository>();
        var wineryRepo = Substitute.For<IWineryRepository>();
        var locationRepo = Substitute.For<ILocationRepository>();
        var grapeRepo = Substitute.For<IGrapeRepository>();

        locationRepo.ExistsByIdAsync(1, Arg.Any<CancellationToken>()).Returns(true);
        wineRepo.CreateWithFirstVintageAsync(Arg.Any<Wine>(), Arg.Any<WineVintage>(), Arg.Any<IEnumerable<WineGrape>>(), Arg.Any<bool>(), Arg.Any<CancellationToken>())
            .Returns(ci => ci.Arg<Wine>() with { Id = 15 });
        wineRepo.GetByIdAsync(15, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 15, Name = "Malbec Reserva", WineryNameText = "Bodega Trapiche" });
        wineRepo.GetVisibleByIdAsync(15, Arg.Any<int?>(), true, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 15, Name = "Gran Enemigo", WineryNameText = "Aleanna Wines" });
        wineRepo.UpdateAsync(Arg.Any<Wine>(), Arg.Any<CancellationToken>()).Returns(true);

        var service = new WineService(wineRepo, wineryRepo, locationRepo, grapeRepo);

        var createDto = new CreateWineRequestDto(
            WineryId: null,
            WineryNameText: "  bOdEgA   tRaPiChE ",
            Name: "MALBEC  reserva",
            Description: null,
            WineType: "Red",
            LocationId: 1,
            FirstVintage: new CreateWineVintageRequestDto(Year: 2021));

        var created = await service.CreateAsync(createDto, new Actor(5, AppRoles.User));
        Assert.Equal("Malbec Reserva", created.Name);
        Assert.Equal("Bodega Trapiche", created.WineryNameText);

        var updateDto = new UpdateWineRequestDto(
            WineryId: null,
            WineryNameText: "ALEANNA wines",
            Name: "gran ENEMIGO",
            Description: null,
            WineType: "Red",
            LocationId: 1);

        await service.UpdateAsync(15, updateDto, new Actor(1, AppRoles.Admin));
        await wineRepo.Received(1).UpdateAsync(
            Arg.Is<Wine>(w => w.Name == "Gran Enemigo" && w.WineryNameText == "Aleanna Wines"),
            Arg.Any<CancellationToken>());
    }
}
