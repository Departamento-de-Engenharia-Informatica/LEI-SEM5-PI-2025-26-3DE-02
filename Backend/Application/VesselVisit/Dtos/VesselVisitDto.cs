using Domain.VesselVisit;

namespace Application.VesselVisit.Dtos;

public record VesselVisitDto(
    int Id,
    string ImoNumber,
    DateTimeOffset EstimatedArrival,
    DateTimeOffset EstimatedDeparture,
    VesselVisitStatus Status,
    List<CrewMemberDto> CrewMembers,
    List<CargoManifestDto> CargoManifests,
    int CreatedBy,
    DateTime CreatedAt,
    DateTime UpdatedAt);
