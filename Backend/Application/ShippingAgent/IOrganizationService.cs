namespace Application.ShippingAgent;

using Application.ShippingAgent.Dtos;
using Domain.ShippingAgent;

public interface IOrganizationService
{
    Task<List<OrganizationResponseDto>> GetOrganizations();
    Task<OrganizationResponseDto> GetOrganizationById(string id);
    Task<OrganizationResponseDto?> RegisterOrganization(CreateOrganizationDto newOrganization);
    Task<OrganizationResponseDto?> UpdateOrganization(string id, UpdateOrganizationDto dto);
    Task<OrganizationResponseDto?> AddRepresentativeToOrganization(string id, int representativeId);
    Task<OrganizationResponseDto?> RemoveRepresentativeFromOrganization(string id, int representativeId);
}