using Application.ShippingAgent.Dtos;

namespace Application.Vessel.Dtos;

using Domain.Vessel;

public record VesselRecordDto(
    string ImoNumber,
    string Name,
    OrganizationDto Owner,
    VesselTypeDto VesselType);