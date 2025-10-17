namespace Application.ShippingAgent.Dtos;

using Domain.Shared;
using Domain.ShippingAgent;

public record RepresentativeResponseDto(
    int CitizenId,
    string Name,
    string Nationality,
    Email Email,
    Phone PhoneNumber,
    RepresentativeStatus Status,
    OrganizationDto? ShippingAgentOrganization);