using System.Data;
using AyVino.Api.Common.Exceptions;
using AyVino.Api.Features.Catalog.DTOs;
using AyVino.Api.Features.Catalog.Repositories;
using AyVino.Api.Features.Catalog.Services;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.Api.Features.Wines.Enums;
using AyVino.Api.Features.Wines.Repositories;
using AyVino.Api.Features.Wines.Services;
using Dapper;
using Microsoft.Extensions.Caching.Memory;

namespace AyVino.UnitTests;

public class CatalogFeedAndRatingTests
{
    private sealed class FakeCatalogRepository : ICatalogRepository
    {
        public string? LastSeed { get; private set; }
        public int LastPageNumber { get; private set; }
        public int LastPageSize { get; private set; }
        public int LastWinesPerBlock { get; private set; }

        public Task<CatalogFiltersResponseDto> GetFiltersAsync(CancellationToken ct = default) =>
            Task.FromResult(new CatalogFiltersResponseDto([], [], []));

        public Task<IReadOnlyList<WineSuggestionDto>> GetWineSuggestionsAsync(string searchKey, int? grapeId, int? stateId, int? wineryId, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<WineSuggestionDto>>([]);

        public Task<IReadOnlyList<WinerySuggestionDto>> GetWinerySuggestionsAsync(string searchKey, int? grapeId, int? stateId, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<WinerySuggestionDto>>([]);

        public Task<IReadOnlyList<CatalogFilterItemDto>> GetAvailableGrapesAsync(int? wineryId = null, int? stateId = null, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<CatalogFilterItemDto>>([]);

        public Task<IReadOnlyList<CatalogFilterItemDto>> GetAvailableProvincesAsync(int? wineryId = null, int? grapeId = null, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<CatalogFilterItemDto>>([]);

        public Task<CatalogFeedResponseDto> GetFeedAsync(string seed, int pageNumber, int pageSize, int winesPerBlock, CancellationToken ct = default)
        {
            LastSeed = seed;
            LastPageNumber = pageNumber;
            LastPageSize = pageSize;
            LastWinesPerBlock = winesPerBlock;

            return Task.FromResult(new CatalogFeedResponseDto(
                Seed: seed,
                PageNumber: pageNumber,
                PageSize: pageSize,
                TotalWineries: 5,
                HasMore: pageNumber == 1,
                Blocks: []));
        }
    }

    [Fact]
    public async Task GetFeedAsync_GeneratesSeedWhenMissing_AndForwardsTrimmedParameters()
    {
        var repo = new FakeCatalogRepository();
        var service = new CatalogService(repo, new MemoryCache(new MemoryCacheOptions()));

        var generated = await service.GetFeedAsync(seed: null, pageNumber: 1, pageSize: 4, winesPerBlock: 12);
        Assert.False(string.IsNullOrWhiteSpace(generated.Seed));
        Assert.Equal(generated.Seed, repo.LastSeed);

        var explicitSeed = await service.GetFeedAsync(seed: "  abc123  ", pageNumber: 2, pageSize: 4, winesPerBlock: 8);
        Assert.Equal("abc123", explicitSeed.Seed);
        Assert.Equal(2, repo.LastPageNumber);
        Assert.Equal(4, repo.LastPageSize);
        Assert.Equal(8, repo.LastWinesPerBlock);
    }

    [Theory]
    [InlineData(0, 4, 12)]
    [InlineData(1, 0, 12)]
    [InlineData(1, 13, 12)]
    [InlineData(1, 4, 0)]
    [InlineData(1, 4, 25)]
    public async Task GetFeedAsync_ThrowsValidationException_OnInvalidPagingBounds(int pageNumber, int pageSize, int winesPerBlock)
    {
        var repo = new FakeCatalogRepository();
        var service = new CatalogService(repo, new MemoryCache(new MemoryCacheOptions()));

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.GetFeedAsync("seed-1", pageNumber, pageSize, winesPerBlock));
    }

    [Fact]
    public void BuildCatalogSearchParameters_SetsMinRatingParameter()
    {
        var parameters = WineRepository.BuildCatalogSearchParameters(
            search: null,
            name: null,
            winery: null,
            year: null,
            wineType: null,
            currentUserId: null,
            isAdmin: false,
            grapeId: null,
            stateId: null,
            wineryId: null,
            origin: null,
            minRating: 4.5m,
            out _);

        Assert.NotNull(parameters);
        Assert.Equal(4.5m, parameters!.Get<decimal?>("MinRating"));
    }

    [Fact]
    public void Dapper_Materializes_FeedWineryRow_WithGuidAndNullLogoImageId()
    {
        var table = new DataTable();
        table.Columns.Add("Id", typeof(int));
        table.Columns.Add("Name", typeof(string));
        table.Columns.Add("Region", typeof(string));
        table.Columns.Add("LogoImageId", typeof(Guid));
        table.Columns.Add("TotalWines", typeof(int));

        var logoId = Guid.NewGuid();
        table.Rows.Add(1, "Bodega Uno", "Mendoza, Argentina", logoId, 5);
        table.Rows.Add(2, "Bodega Dos", "Salta, Argentina", DBNull.Value, 3);

        using var reader = table.CreateDataReader();
        var parser = reader.GetRowParser<CatalogRepository.FeedWineryRow>();

        Assert.True(reader.Read());
        var row1 = parser(reader);
        Assert.Equal(1, row1.Id);
        Assert.Equal("Bodega Uno", row1.Name);
        Assert.Equal(logoId, row1.LogoImageId);
        Assert.Equal(5, row1.TotalWines);

        Assert.True(reader.Read());
        var row2 = parser(reader);
        Assert.Equal(2, row2.Id);
        Assert.Null(row2.LogoImageId);
        Assert.Equal(3, row2.TotalWines);
    }

    [Fact]
    public void Dapper_Materializes_CatalogWineItemDto_ForCommunityAndOfficialRows()
    {
        var table = new DataTable();
        table.Columns.Add("Id", typeof(int));
        table.Columns.Add("WineryId", typeof(int));
        table.Columns.Add("WineryNameText", typeof(string));
        table.Columns.Add("WineryName", typeof(string));
        table.Columns.Add("Name", typeof(string));
        table.Columns.Add("Description", typeof(string));
        table.Columns.Add("WineType", typeof(string));
        table.Columns.Add("LocationId", typeof(int));
        table.Columns.Add("RegionName", typeof(string));
        table.Columns.Add("Varietal", typeof(string));
        table.Columns.Add("Vintage", typeof(int));
        table.Columns.Add("ImageId", typeof(Guid));
        table.Columns.Add("ImageUrl", typeof(string));
        table.Columns.Add("SourceType", typeof(string));
        table.Columns.Add("DuplicateOfWineId", typeof(int));
        table.Columns.Add("AverageRating", typeof(decimal));
        table.Columns.Add("ReviewCount", typeof(int));
        table.Columns.Add("WineryLogoImageId", typeof(Guid));

        table.Rows.Add(
            99,
            DBNull.Value,
            "Finca Vecinal",
            "Finca Vecinal",
            "Vino Comunitario",
            DBNull.Value,
            "Red",
            DBNull.Value,
            "Comunidad AyVino",
            "Malbec",
            2022,
            DBNull.Value,
            DBNull.Value,
            "Community",
            DBNull.Value,
            4.2m,
            3,
            DBNull.Value);

        using var reader = table.CreateDataReader();
        var parser = reader.GetRowParser<CatalogWineItemDto>();

        Assert.True(reader.Read());
        var dto = parser(reader);
        Assert.Equal(99, dto.Id);
        Assert.Null(dto.WineryId);
        Assert.Null(dto.WineryLogoImageId);
        Assert.Equal("Community", dto.SourceType);
    }
}
