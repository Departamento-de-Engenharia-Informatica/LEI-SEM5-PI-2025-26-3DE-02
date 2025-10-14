using Domain.ShippingAgent;
using System.ComponentModel.DataAnnotations;

namespace Application.ShippingAgent.Dtos;
using Domain.Shared;
public record RepresentativeDto(
    int CitizenId,
    string Name,
    string Nationality,
    Email Email, 
    Phone PhoneNumber,
    RepresentativeStatus Status);