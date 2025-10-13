using Domain.ShippingAgent;

namespace Application.ShippingAgent.Dtos;

public record ActivateDeactivateRepresentativeDto(
    int CitizenId,
    string Name,
    RepresentativeStatus Status);