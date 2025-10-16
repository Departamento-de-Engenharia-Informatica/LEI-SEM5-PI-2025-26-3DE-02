namespace Application.Vessel.Dtos;

public record VesselTypeResponseDto(
    int Id,
    string Name,
    string Description,
    int Capacity,
    int MaxNumberOfRows,
    int MaxNumberOfBays,
    int MaxNumberOfTiers);