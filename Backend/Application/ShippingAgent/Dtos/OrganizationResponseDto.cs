namespace Application.ShippingAgent.Dtos;

using Domain.ShippingAgent;

public record OrganizationResponseDto(
    string Id,
    string LegalName,
    string AlternativeName,
    Address Address,
    string TaxNumber,
    List<RepresentativeDto> Representatives);