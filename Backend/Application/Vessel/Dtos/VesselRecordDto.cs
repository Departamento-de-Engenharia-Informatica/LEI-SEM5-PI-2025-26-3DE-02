using Application.ShippingAgent.Dtos;

namespace Application.Vessel.Dtos;

using Domain.Vessel;

public record VesselRecordDto(
    string ImoNumber,
    string Name,
    string VesselOwnerName,
    string VesselOperatorName,
    double Length,
    double Beam,
    double Draft,
    VesselTypeDto VesselType);