using System.Text.Json;
using System.Text.Json.Serialization;
using AyVino.Api.Features.Cellars.DTOs;
using AyVino.Api.Features.Grapes.DTOs;
using AyVino.Api.Features.Grapes.Enums;
using AyVino.Api.Features.WineryCatalog.DTOs;
using AyVino.Api.Features.Wines.DTOs;
using AyVino.UnitTests.Validation;

namespace AyVino.UnitTests.Common;

public class JsonContractTests
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    [Fact]
    public void Serialize_EnumProperty_SerializesAsString()
    {
        var dto = new CreateGrapeRequestDto(
            Name: "Malbec",
            ColorType: ColorType.Red,
            TypicalBody: TypicalBody.Full,
            TypicalTannins: TypicalTannins.Astringent,
            TypicalAcidity: TypicalAcidity.Medium
        );

        var json = JsonSerializer.Serialize(dto, JsonOptions);

        Assert.Contains("\"colorType\":\"Red\"", json);
        Assert.Contains("\"typicalBody\":\"Full\"", json);
        Assert.DoesNotContain("\"colorType\":1", json);
    }

    [Fact]
    public void Deserialize_EnumAsString_DeserializesSuccessfully()
    {
        var json = """
        {
            "name": "Malbec",
            "colorType": "Red",
            "typicalBody": "Full",
            "typicalTannins": "Astringent",
            "typicalAcidity": "Medium"
        }
        """;

        var dto = JsonSerializer.Deserialize<CreateGrapeRequestDto>(json, JsonOptions);

        Assert.NotNull(dto);
        Assert.Equal(ColorType.Red, dto.ColorType);
        Assert.Equal(TypicalBody.Full, dto.TypicalBody);
        Assert.Equal(TypicalTannins.Astringent, dto.TypicalTannins);
        Assert.Equal(TypicalAcidity.Medium, dto.TypicalAcidity);
    }

    [Fact]
    public void Deserialize_EnumAsNumber_DeserializesSuccessfully()
    {
        var json = """
        {
            "name": "Malbec",
            "colorType": 1,
            "typicalBody": 50,
            "typicalTannins": 50,
            "typicalAcidity": 30
        }
        """;

        var dto = JsonSerializer.Deserialize<CreateGrapeRequestDto>(json, JsonOptions);

        Assert.NotNull(dto);
        Assert.Equal(ColorType.Red, dto.ColorType);
        Assert.Equal(TypicalBody.Full, dto.TypicalBody);
        Assert.Equal(TypicalTannins.Astringent, dto.TypicalTannins);
        Assert.Equal(TypicalAcidity.Medium, dto.TypicalAcidity);
    }

    [Fact]
    public void Deserialize_InvalidEnumString_ThrowsJsonException()
    {
        var json = """
        {
            "name": "Malbec",
            "colorType": "ColorInexistente"
        }
        """;

        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<CreateGrapeRequestDto>(json, JsonOptions));
    }

    [Fact]
    public void Deserialize_UndefinedEnumNumber_FailsEnumDataTypeValidation()
    {
        var json = """
        {
            "name": "Malbec",
            "colorType": 99
        }
        """;

        var dto = JsonSerializer.Deserialize<CreateGrapeRequestDto>(json, JsonOptions);
        Assert.NotNull(dto);

        var validationResults = ValidationTestHelper.Validate(dto);
        Assert.NotEmpty(validationResults);
        Assert.Contains(validationResults, r => r.ErrorMessage == "El tipo de color no es válido.");
    }

    [Fact]
    public void SerializeAndDeserialize_DateOnly_UsesIsoFormat()
    {
        var originalDto = new AddCellarItemRequestDto(
            WineVintageId: 5,
            Quantity: 2,
            PurchaseDate: new DateOnly(2026, 5, 20),
            Notes: "Cosecha especial"
        );

        var json = JsonSerializer.Serialize(originalDto, JsonOptions);

        Assert.Contains("\"purchaseDate\":\"2026-05-20\"", json);

        var deserialized = JsonSerializer.Deserialize<AddCellarItemRequestDto>(json, JsonOptions);
        Assert.NotNull(deserialized);
        Assert.Equal(new DateOnly(2026, 5, 20), deserialized.PurchaseDate);
    }

    [Fact]
    public void SerializeAndDeserialize_WineVintageDtos_IncludeServingTemperatureMax()
    {
        var req = new CreateWineVintageRequestDto(
            Year: 2022,
            AlcoholContent: 14.5m,
            ServingTemperature: 16,
            AgingAdvice: "10 años",
            Grapes: null,
            ServingTemperatureMax: 18);

        var json = JsonSerializer.Serialize(req, JsonOptions);
        Assert.Contains("\"servingTemperature\":16", json);
        Assert.Contains("\"servingTemperatureMax\":18", json);

        var parsed = JsonSerializer.Deserialize<CreateWineVintageRequestDto>(json, JsonOptions);
        Assert.NotNull(parsed);
        Assert.Equal(16, parsed.ServingTemperature);
        Assert.Equal(18, parsed.ServingTemperatureMax);

        var resp = new WineVintageResponseDto(
            Id: 1,
            WineId: 10,
            Year: 2022,
            AlcoholContent: 14.5m,
            ServingTemperature: 16,
            AgingAdvice: "10 años",
            ImageId: null,
            ApprovalStatus: "Approved",
            UploadedByUserId: 1,
            RegisterDate: DateTime.UtcNow,
            AverageRating: null,
            ReviewCount: 0,
            Grapes: [],
            ServingTemperatureMax: 18);

        var respJson = JsonSerializer.Serialize(resp, JsonOptions);
        Assert.Contains("\"servingTemperatureMax\":18", respJson);
    }

    [Fact]
    public void Serialize_GrapeResponseDto_IncludesTypicalFruitAsString()
    {
        var dto = new GrapeResponseDto(
            Id: 1,
            Name: "Malbec",
            ColorType: "Red",
            TypicalBody: "MediumFull",
            TypicalTannins: "MediumAstringent",
            TypicalAcidity: "Medium",
            Description: null,
            TypicalFruit: "MediumHigh");

        var json = JsonSerializer.Serialize(dto, JsonOptions);
        Assert.Contains("\"typicalFruit\":\"MediumHigh\"", json);
    }

    [Fact]
    public void Serialize_WineryCatalogDtos_UsesExpectedCamelCaseNames()
    {
        var totals = new WineryCatalogTotalsDto(2, 2, 1, 1, 0, LabelsIncomplete: 1);
        var vintage = new WineryCatalogVintageDto(
            Id: 10,
            Year: 2022,
            AlcoholContent: 14m,
            ServingTemperature: 16,
            AgingAdvice: "12 meses",
            ImageId: null,
            ApprovalStatus: "Approved",
            AverageRating: null,
            ReviewCount: 0,
            RegisterDate: DateTime.UtcNow,
            Grapes: [],
            ServingTemperatureMax: 18,
            MissingData: ["image"]);
        var wine = new WineryCatalogWineDto(
            Id: 1,
            Name: "Malbec",
            Description: "Nota",
            WineType: "Red",
            SourceType: "Official",
            AverageRating: null,
            ReviewCount: 0,
            Vintages: [vintage],
            MissingData: ["image"],
            IsComplete: false);
        var response = new WineryCatalogResponseDto(5, "Approved", totals, false, [wine]);

        var json = JsonSerializer.Serialize(response, JsonOptions);

        Assert.Contains("\"labelsIncomplete\":1", json);
        Assert.Contains("\"missingData\":[\"image\"]", json);
        Assert.Contains("\"isComplete\":false", json);
    }
}
