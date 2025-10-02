namespace Application.Vessel.Dtos;

using Domain.Vessel;

public record VesselRecordDto(
    string ImoNumber,
    string Name,
    string Owner,
    VesselType VesselType);