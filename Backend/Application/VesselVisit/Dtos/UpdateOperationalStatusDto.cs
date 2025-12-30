using Domain.VesselVisit;

namespace Application.VesselVisit.Dtos;

/// <summary>
/// DTO for updating the operational status of a vessel
/// </summary>
public record UpdateOperationalStatusDto(OperationalStatus OperationalStatus);

