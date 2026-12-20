using System.ComponentModel.DataAnnotations;

namespace AyVino.Api.Features.Wineries.DTOs;

public record UpdateWineryLocationRequestDto(
    int? LocationId = null,
    decimal? Latitude = null,
    decimal? Longitude = null,
    [property: StringLength(250, ErrorMessage = "La dirección no puede superar los 250 caracteres.")] string? Address = null);
