namespace Application.ShippingAgent;

using Application.ShippingAgent.Dtos;
using Domain.ShippingAgent;

public interface IOrganizationService
{
    Task<List<OrganizationResponseDto>> GetOrganizations();
    Task<OrganizationResponseDto> GetOrganizationById(OrganizationId id);
    Task<OrganizationResponseDto?> RegisterOrganization(CreateOrganizationDto newOrganization);
    Task<OrganizationResponseDto?> UpdateOrganization(OrganizationId id, UpdateOrganizationDto dto);
    Task<OrganizationResponseDto?> AddRepresentativeToOrganization(OrganizationId id, int representativeId);
    Task<OrganizationResponseDto?> RemoveRepresentativeFromOrganization(OrganizationId id, int representativeId);
}