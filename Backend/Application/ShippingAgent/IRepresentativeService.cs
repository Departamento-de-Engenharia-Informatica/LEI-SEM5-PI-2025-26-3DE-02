using Application.ShippingAgent.Dtos;
using Domain.ShippingAgent;

namespace Application.ShippingAgent;

public interface IRepresentativeService
{
    Task<List<RepresentativeResponseDto>> GetRepresentatives();
    Task<RepresentativeResponseDto> GetRepresentativeById(int id);
    Task<Representative?> RegisterRepresentative(CreateRepresentativeDto newRepresentative);
    Task<RepresentativeResponseDto?> UpdateRepresentative(int id, UpdateRepresentativeDto dto);
    Task<ActivateDeactivateRepresentativeDto> DeactivateRepresentative(int id);
    Task<ActivateDeactivateRepresentativeDto> ActivateRepresentative(int id);
}