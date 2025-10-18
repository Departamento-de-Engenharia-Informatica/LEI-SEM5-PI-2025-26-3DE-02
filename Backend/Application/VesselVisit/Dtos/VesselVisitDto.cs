using Domain.VesselVisit;

namespace Application.VesselVisit.Dtos;

public record VesselVisitDto(
    int Id,
    string ImoNumber,
    DateTimeOffset EstimatedArrival,
    DateTimeOffset EstimatedDeparture,
    VesselVisitStatus Status,
    int? AssignedDockId,
    string? RejectionReason,
    List<CrewMemberDto> CrewMembers,
    List<CargoManifestDto> CargoManifests,
    List<VesselVisitDecisionDto> DecisionLog,
    int CreatedBy,
    DateTime CreatedAt,
    DateTime UpdatedAt);
