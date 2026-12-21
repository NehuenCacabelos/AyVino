using AyVino.Api.Common.Text;
using AyVino.Api.Migrations;
using FluentMigrator;

namespace AyVino.UnitTests.Migrations;

public class SeedDemoReviewUsersAndRatingsTests
{
    [Fact]
    public void MigrationAttribute_ShouldHaveExpectedVersion()
    {
        var attr = Attribute.GetCustomAttribute(
            typeof(M20261220002_SeedDemoReviewUsersAndRatings),
            typeof(MigrationAttribute)) as MigrationAttribute;

        Assert.NotNull(attr);
        Assert.Equal(20261220002, attr!.Version);
    }

    [Fact]
    public void GenerateUniqueRandomUsernames_ShouldReturn10UniqueTitleCaseNames()
    {
        var names = M20261220002_SeedDemoReviewUsersAndRatings.GenerateUniqueRandomUsernames(new Random(42), 10);

        Assert.Equal(10, names.Count);
        Assert.Equal(10, names.Distinct(StringComparer.OrdinalIgnoreCase).Count());
        foreach (var name in names)
        {
            Assert.Equal(TextNormalizer.ToTitleCase(name), name);
        }
    }

    [Fact]
    public void ReviewComments_ShouldContainBothCasualAndTechnicalComments()
    {
        var comments = M20261220002_SeedDemoReviewUsersAndRatings.ReviewComments
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .ToList();

        Assert.True(comments.Count >= 12);
        Assert.Contains(comments, c => c!.Contains("asado", StringComparison.OrdinalIgnoreCase));
        Assert.Contains(comments, c => c!.Contains("Taninos", StringComparison.OrdinalIgnoreCase));
    }
}
