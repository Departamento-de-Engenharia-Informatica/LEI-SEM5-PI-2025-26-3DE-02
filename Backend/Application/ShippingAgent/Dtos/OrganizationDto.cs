namespace Application.ShippingAgent.Dtos;

using Domain.ShippingAgent;

public record OrganizationDto(
    string Id,
    string LegalName,
    string AlternativeName,
    Address Address,
    string TaxNumber);