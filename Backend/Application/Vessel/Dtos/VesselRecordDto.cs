using Application.ShippingAgent.Dtos;

namespace Application.Vessel.Dtos;

using Domain.Vessel;

public record VesselRecordDto(
    string ImoNumber,
    string Name,
    string VesselOwner,
    string VesselOperator,
    double Length,
    double Beam,
    double Draft,
    VesselTypeDto VesselType);