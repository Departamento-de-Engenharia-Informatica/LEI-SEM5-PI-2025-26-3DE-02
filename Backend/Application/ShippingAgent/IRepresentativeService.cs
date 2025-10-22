using Application.ShippingAgent.Dtos;
using Domain.ShippingAgent;

namespace Application.ShippingAgent;

public interface IRepresentativeService
{
    Task<List<RepresentativeResponseDto>> GetRepresentatives();
    Task<RepresentativeResponseDto> GetRepresentativeById(CitizenId id);
    Task<RepresentativeResponseDto?> RegisterRepresentative(CreateRepresentativeDto newRepresentative);
    Task<RepresentativeResponseDto?> UpdateRepresentative(CitizenId id, UpdateRepresentativeDto dto);
    Task<RepresentativeResponseDto?> ChangeCitizenId(CitizenId currentId, int newId);
    Task<ActivateDeactivateRepresentativeDto> DeactivateRepresentative(CitizenId id);
    Task<ActivateDeactivateRepresentativeDto> ActivateRepresentative(CitizenId id);
}