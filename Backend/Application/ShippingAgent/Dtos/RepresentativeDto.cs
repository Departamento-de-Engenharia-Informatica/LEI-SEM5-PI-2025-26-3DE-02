using Domain.ShippingAgent;

namespace Application.ShippingAgent.Dtos;
using Domain.Shared;
public record RepresentativeDto(
    int CitizenId,
    string Name,
    string Nationality,
    Email Email, 
    Phone PhoneNumber,
    RepresentativeStatus Status);