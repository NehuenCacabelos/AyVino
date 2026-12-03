using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Reviews.DTOs;
using AyVino.Api.Features.Reviews.Models;
using AyVino.Api.Features.Reviews.Repositories;
using AyVino.Api.Features.Reviews.Services;
using AyVino.Api.Features.Wineries.Models;
using AyVino.Api.Features.Wineries.Repositories;
using AyVino.Api.Features.Wines.Models;
using AyVino.Api.Features.Wines.Repositories;
using NSubstitute;

namespace AyVino.UnitTests.Authorization;

public class ReviewServiceWineryAuthorizationTests
{
    private readonly IReviewRepository _reviewRepo = Substitute.For<IReviewRepository>();
    private readonly IWineVintageRepository _vintageRepo = Substitute.For<IWineVintageRepository>();
    private readonly IWineRepository _wineRepo = Substitute.For<IWineRepository>();
    private readonly IWineryRepository _wineryRepo = Substitute.For<IWineryRepository>();

    private ReviewService CreateService() =>
        new(_reviewRepo, _vintageRepo, null, _wineRepo, _wineryRepo);

    [Fact]
    public async Task CreateAsync_WineryOverOwnWineVintage_CreatesReview()
    {
        var actor = new Actor(10, AppRoles.Winery, "bodega-propia");
        var request = new CreateReviewRequestDto(WineVintageId: 50, Rating: 4.5m, Comment: "Nota oficial");

        _vintageRepo.GetByIdAsync(50, Arg.Any<CancellationToken>())
            .Returns(new WineVintage { Id = 50, WineId = 20, Year = 2022 });
        _wineRepo.GetByIdAsync(20, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 20, WineryId = 7, Name = "Malbec Reserva" });
        _wineryRepo.GetByIdAsync(7, Arg.Any<CancellationToken>())
            .Returns(new Winery { Id = 7, UserId = 10, Name = "Bodega Propia" });
        _reviewRepo.ExistsForUserAndVintageAsync(10, 50, Arg.Any<CancellationToken>())
            .Returns(false);
        _reviewRepo.CreateAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>())
            .Returns(123);
        _reviewRepo.GetResponseByIdAsync(123, Arg.Any<CancellationToken>())
            .Returns(new ReviewResponseDto(123, 10, "bodega-propia", 50, 2022, 4.5m, "Nota oficial", DateTime.UtcNow, null));

        var result = await CreateService().CreateAsync(request, actor);

        Assert.Equal(123, result.Id);
        Assert.Equal(4.5m, result.Rating);
        await _reviewRepo.Received(1).CreateAsync(Arg.Is<Review>(r => r.UserId == 10 && r.WineVintageId == 50), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CreateAsync_WineryOverOtherWineryWine_ThrowsForbiddenException()
    {
        var actor = new Actor(10, AppRoles.Winery, "bodega-a");
        var request = new CreateReviewRequestDto(WineVintageId: 50, Rating: 4.0m, Comment: "Intento");

        _vintageRepo.GetByIdAsync(50, Arg.Any<CancellationToken>())
            .Returns(new WineVintage { Id = 50, WineId = 20, Year = 2022 });
        _wineRepo.GetByIdAsync(20, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 20, WineryId = 8, Name = "Vino Ajeno" });
        _wineryRepo.GetByIdAsync(8, Arg.Any<CancellationToken>())
            .Returns(new Winery { Id = 8, UserId = 99, Name = "Bodega B" });

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().CreateAsync(request, actor));

        Assert.Equal("Una bodega solo puede reseñar sus propios vinos.", ex.Message);
        await _reviewRepo.DidNotReceive().CreateAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CreateAsync_WineryOverCommunityWineWithoutWinery_ThrowsForbiddenException()
    {
        var actor = new Actor(10, AppRoles.Winery, "bodega-a");
        var request = new CreateReviewRequestDto(WineVintageId: 50, Rating: 4.0m, Comment: "Comunitario");

        _vintageRepo.GetByIdAsync(50, Arg.Any<CancellationToken>())
            .Returns(new WineVintage { Id = 50, WineId = 20, Year = 2022 });
        _wineRepo.GetByIdAsync(20, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 20, WineryId = null, Name = "Vino Comunitario" });

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            CreateService().CreateAsync(request, actor));

        Assert.Equal("Una bodega solo puede reseñar sus propios vinos.", ex.Message);
        await _wineryRepo.DidNotReceive().GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>());
        await _reviewRepo.DidNotReceive().CreateAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CreateAsync_RegularUserOverAnyWine_CreatesReview()
    {
        var actor = new Actor(25, AppRoles.User, "catador");
        var request = new CreateReviewRequestDto(WineVintageId: 50, Rating: 4.0m, Comment: "Muy bueno");

        _vintageRepo.ExistsByIdAsync(50, Arg.Any<CancellationToken>()).Returns(true);
        _reviewRepo.ExistsForUserAndVintageAsync(25, 50, Arg.Any<CancellationToken>()).Returns(false);
        _reviewRepo.CreateAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>()).Returns(200);
        _reviewRepo.GetResponseByIdAsync(200, Arg.Any<CancellationToken>())
            .Returns(new ReviewResponseDto(200, 25, "catador", 50, 2022, 4.0m, "Muy bueno", DateTime.UtcNow, null));

        var result = await CreateService().CreateAsync(request, actor);

        Assert.Equal(200, result.Id);
        await _wineRepo.DidNotReceive().GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CreateAsync_DuplicateReview_StillThrowsConflictException()
    {
        var userActor = new Actor(25, AppRoles.User, "catador");
        var request = new CreateReviewRequestDto(WineVintageId: 50, Rating: 4.0m, Comment: "Repetida");

        _vintageRepo.ExistsByIdAsync(50, Arg.Any<CancellationToken>()).Returns(true);
        _reviewRepo.ExistsForUserAndVintageAsync(25, 50, Arg.Any<CancellationToken>()).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().CreateAsync(request, userActor));

        var wineryActor = new Actor(10, AppRoles.Winery, "bodega-propia");
        _vintageRepo.GetByIdAsync(50, Arg.Any<CancellationToken>())
            .Returns(new WineVintage { Id = 50, WineId = 20, Year = 2022 });
        _wineRepo.GetByIdAsync(20, Arg.Any<CancellationToken>())
            .Returns(new Wine { Id = 20, WineryId = 7, Name = "Malbec Reserva" });
        _wineryRepo.GetByIdAsync(7, Arg.Any<CancellationToken>())
            .Returns(new Winery { Id = 7, UserId = 10, Name = "Bodega Propia" });
        _reviewRepo.ExistsForUserAndVintageAsync(10, 50, Arg.Any<CancellationToken>()).Returns(true);

        await Assert.ThrowsAsync<ConflictException>(() =>
            CreateService().CreateAsync(request, wineryActor));
    }
}
