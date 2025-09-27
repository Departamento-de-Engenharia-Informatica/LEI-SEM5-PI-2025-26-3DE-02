namespace Application.Vessel.Dtos;

public record VesselTypeDto(
    string Name,
    string Description,
    int Capacity,
    int MaxNumberOfRows,
    int MaxNumberOfBays,
    int MaxNumberOfTiers);