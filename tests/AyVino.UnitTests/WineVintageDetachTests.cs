using AyVino.Api.Common.Constants;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Common.Security;
using AyVino.Api.Features.Grapes.Repositories;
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

public class WineVintageDetachTests
{
    private readonly IWineVintageRepository _vintageRepo = Substitute.For<IWineVintageRepository>();
    private readonly IWineRepository _wineRepo = Substitute.For<IWineRepository>();
    private readonly IWineryRepository _wineryRepo = Substitute.For<IWineryRepository>();
    private readonly IGrapeRepository _grapeRepo = Substitute.For<IGrapeRepository>();

    private WineVintageService CreateService() =>
        new(_vintageRepo, _wineRepo, _grapeRepo, _wineryRepo);

    [Fact]
    public async Task DetachToCommunityAsync_RejectedThirdPartyVintage_MovesVintageToIndependentCommunityWine()
    {
        // Arrange: Bodega (UserId=50) tiene vino 10 con añada oficial 2022 y comunitaria rechazada 2021 (uploader=999)
        var wine = new Wine { Id = 10, WineryId = 5, Name = "Santa Julia", WineType = WineType.White, SourceType = SourceType.Official };
        var winery = new Winery { Id = 5, UserId = 50, Name = "Santa Julia", Status = WineryStatus.Approved };
        var rejectedVintage = new WineVintage { Id = 201, WineId = 10, Year = 2021, UploadedByUserId = 999, ApprovalStatus = ApprovalStatus.Rejected };
        var officialVintage = new WineVintage { Id = 202, WineId = 10, Year = 2022, UploadedByUserId = 50, ApprovalStatus = ApprovalStatus.Approved };

        _vintageRepo.GetByIdAsync(201, Arg.Any<CancellationToken>()).Returns(rejectedVintage);
        _wineRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(wine);
        _wineryRepo.GetByIdAsync(5, Arg.Any<CancellationToken>()).Returns(winery);
        _vintageRepo.GetAllByWineIdAsync(10, Arg.Any<CancellationToken>()).Returns([officialVintage, rejectedVintage]);
        _vintageRepo.DetachToCommunityWineAsync(10, 201, Arg.Any<Wine>(), ApprovalStatus.Pending, Arg.Any<CancellationToken>())
            .Returns(777);

        var service = CreateService();

        // Act
        var result = await service.DetachToCommunityAsync(10, 201, new Actor(50, AppRoles.Winery));

        // Assert
        Assert.Equal(777, result.DetachedWineId);
        Assert.Equal(201, result.VintageId);
        Assert.Equal("Pending", result.ApprovalStatus);
        await _vintageRepo.Received(1).DetachToCommunityWineAsync(
            10,
            201,
            Arg.Is<Wine>(w => w.WineryId == null && w.SourceType == SourceType.Community && w.WineryNameText == "Santa Julia"),
            ApprovalStatus.Pending,
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task DetachToCommunityAsync_SoleVintage_ThrowsConflictException()
    {
        var wine = new Wine { Id = 10, WineryId = 5, Name = "Santa Julia", WineType = WineType.White, SourceType = SourceType.Official };
        var winery = new Winery { Id = 5, UserId = 50, Name = "Santa Julia", Status = WineryStatus.Approved };
        var vintage = new WineVintage { Id = 201, WineId = 10, Year = 2021, UploadedByUserId = 999, ApprovalStatus = ApprovalStatus.Rejected };

        _vintageRepo.GetByIdAsync(201, Arg.Any<CancellationToken>()).Returns(vintage);
        _wineRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(wine);
        _wineryRepo.GetByIdAsync(5, Arg.Any<CancellationToken>()).Returns(winery);
        _vintageRepo.GetAllByWineIdAsync(10, Arg.Any<CancellationToken>()).Returns([vintage]);

        var service = CreateService();

        await Assert.ThrowsAsync<ConflictException>(() =>
            service.DetachToCommunityAsync(10, 201, new Actor(50, AppRoles.Winery)));
    }

    [Fact]
    public async Task DetachToCommunityAsync_OwnApprovedVintage_AsWineryOwner_ThrowsValidationException()
    {
        var wine = new Wine { Id = 10, WineryId = 5, Name = "Santa Julia", WineType = WineType.White, SourceType = SourceType.Official };
        var winery = new Winery { Id = 5, UserId = 50, Name = "Santa Julia", Status = WineryStatus.Approved };
        var ownApproved = new WineVintage { Id = 202, WineId = 10, Year = 2022, UploadedByUserId = 50, ApprovalStatus = ApprovalStatus.Approved };

        _vintageRepo.GetByIdAsync(202, Arg.Any<CancellationToken>()).Returns(ownApproved);
        _wineRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(wine);
        _wineryRepo.GetByIdAsync(5, Arg.Any<CancellationToken>()).Returns(winery);

        var service = CreateService();

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.DetachToCommunityAsync(10, 202, new Actor(50, AppRoles.Winery)));
    }

    [Fact]
    public async Task DetachToCommunityAsync_UnrelatedUser_ThrowsForbiddenException()
    {
        var wine = new Wine { Id = 10, WineryId = 5, Name = "Santa Julia", WineType = WineType.White, SourceType = SourceType.Official };
        var winery = new Winery { Id = 5, UserId = 50, Name = "Santa Julia", Status = WineryStatus.Approved };
        var vintage = new WineVintage { Id = 201, WineId = 10, Year = 2021, UploadedByUserId = 999, ApprovalStatus = ApprovalStatus.Rejected };

        _vintageRepo.GetByIdAsync(201, Arg.Any<CancellationToken>()).Returns(vintage);
        _wineRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(wine);
        _wineryRepo.GetByIdAsync(5, Arg.Any<CancellationToken>()).Returns(winery);

        var service = CreateService();

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            service.DetachToCommunityAsync(10, 201, new Actor(123, AppRoles.User)));
    }

    [Fact]
    public async Task ChangeStatusAsync_WineryOwnerRejectsThirdPartyVintage_AutoDetachesToCommunityWine()
    {
        var wine = new Wine { Id = 10, WineryId = 5, Name = "Santa Julia", WineType = WineType.White, SourceType = SourceType.Official };
        var winery = new Winery { Id = 5, UserId = 50, Name = "Santa Julia", Status = WineryStatus.Approved };
        var pendingThirdParty = new WineVintage { Id = 201, WineId = 10, Year = 2021, UploadedByUserId = 999, ApprovalStatus = ApprovalStatus.Pending };
        var officialVintage = new WineVintage { Id = 202, WineId = 10, Year = 2022, UploadedByUserId = 50, ApprovalStatus = ApprovalStatus.Approved };
        var detachedVintage = new WineVintage { Id = 201, WineId = 777, Year = 2021, UploadedByUserId = 999, ApprovalStatus = ApprovalStatus.Pending };

        _vintageRepo.GetByIdAsync(201, Arg.Any<CancellationToken>())
            .Returns(pendingThirdParty, pendingThirdParty, detachedVintage);
        _wineRepo.GetByIdAsync(10, Arg.Any<CancellationToken>()).Returns(wine);
        _wineryRepo.GetByIdAsync(5, Arg.Any<CancellationToken>()).Returns(winery);
        _vintageRepo.GetAllByWineIdAsync(10, Arg.Any<CancellationToken>()).Returns([officialVintage, pendingThirdParty]);
        _vintageRepo.DetachToCommunityWineAsync(10, 201, Arg.Any<Wine>(), ApprovalStatus.Pending, Arg.Any<CancellationToken>())
            .Returns(777);
        _vintageRepo.GetGrapesByVintageIdAsync(201, Arg.Any<CancellationToken>()).Returns([]);

        var service = CreateService();

        // Act
        var result = await service.ChangeStatusAsync(10, 201, new ChangeWineVintageStatusRequestDto("Rejected"), new Actor(50, AppRoles.Winery));

        // Assert
        Assert.Equal(777, result.WineId);
        Assert.Equal("Pending", result.ApprovalStatus);
        await _vintageRepo.Received(1).DetachToCommunityWineAsync(
            10, 201, Arg.Any<Wine>(), ApprovalStatus.Pending, Arg.Any<CancellationToken>());
        await _vintageRepo.DidNotReceive().UpdateStatusAsync(Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>());
    }
}
