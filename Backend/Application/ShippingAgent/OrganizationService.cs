using Domain.Shared;

namespace Application.ShippingAgent;

using Domain.ShippingAgent;
using Domain.Common;
using Dtos;

public class OrganizationService(
    IOrganizationRepository organizationRepository,
    IRepresentativeRepository representativeRepository,
    IUnitOfWork unitOfWork) : IOrganizationService
{
    public async Task<List<OrganizationResponseDto>> GetOrganizations()
    {
        var organizations = await organizationRepository.GetAllAsync();
        return organizations.Select(MapToDto).ToList();
    }

    public async Task<OrganizationResponseDto> GetOrganizationById(OrganizationId id)
    {
        var result = await organizationRepository.GetByIdAsync(id);
        return result == null ? throw new NotFoundHttpException("Organization not found") : MapToDto(result);
    }

    public async Task<OrganizationResponseDto?> RegisterOrganization(CreateOrganizationDto newOrganization)
    {
        var exists = await organizationRepository.OrganizationExists(newOrganization.LegalName,
            newOrganization.AlternativeName, new TaxNumber(newOrganization.TaxNumber));
        if (exists)
            throw new ConflictHttpException(
                "Organization with the same legal name, alternative name or tax number already exists");

        var representative = await representativeRepository.GetByIdAsync(new CitizenId(newOrganization.RepresentativeId));
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.ShippingAgentOrganization != null)
            throw new ConflictHttpException("Representative is already assigned to an organization");

        var representatives = new List<Representative> { representative };

        var organization = new Organization(
            new OrganizationId(newOrganization.Id),
            newOrganization.LegalName,
            newOrganization.AlternativeName,
            new Address(
                newOrganization.Street,
                newOrganization.City,
                newOrganization.Country),
            new TaxNumber(newOrganization.TaxNumber),
            representatives);

        await organizationRepository.AddAsync(organization);
        await unitOfWork.CommitAsync();

        return MapToDto(organization);
    }

    public async Task<OrganizationResponseDto?> UpdateOrganization(OrganizationId id, UpdateOrganizationDto dto)
    {
        var organization = await organizationRepository.GetByIdAsync(id);
        if (organization == null) throw new NotFoundHttpException("Organization not found");

        var exists = await organizationRepository.OrganizationExists(id, dto.LegalName, dto.AlternativeName,
            new TaxNumber(dto.TaxNumber));
        if (exists)
            throw new ConflictHttpException(
                "Organization with the same legal name, alternative name or tax number already exists");

        organization.Update(
            dto.LegalName,
            dto.AlternativeName,
            new Address(
                dto.Street,
                dto.City,
                dto.Country),
            new TaxNumber(dto.TaxNumber));

        await unitOfWork.CommitAsync();

        return MapToDto(organization);
    }

    public async Task<OrganizationResponseDto?> AddRepresentativeToOrganization(OrganizationId id, int representativeId)
    {
        var organization = await organizationRepository.GetByIdAsync(id);
        if (organization == null) throw new NotFoundHttpException("Organization not found");

        var representative = await representativeRepository.GetByIdAsync(new CitizenId(representativeId));
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.ShippingAgentOrganization != null)
            throw new ConflictHttpException("Representative is already assigned to an organization");

        organization.AddRepresentative(representative);
        representative.AssignToOrganization(organization);

        await unitOfWork.CommitAsync();

        return MapToDto(organization);
    }

    public async Task<OrganizationResponseDto?> RemoveRepresentativeFromOrganization(OrganizationId id, int representativeId)
    {
        var organization = await organizationRepository.GetByIdAsync(id);
        if (organization == null) throw new NotFoundHttpException("Organization not found");

        var representative = await representativeRepository.GetByIdAsync(new CitizenId(representativeId));
        if (representative == null || representative.ShippingAgentOrganizationId != id)
            throw new NotFoundHttpException("Representative not found or is not assigned to this organization");

        if (organization.Representatives.Count <= 1)
            throw new ConflictHttpException("Organization must have at least one representative");

        organization.RemoveRepresentative(representative);
        representative.RemoveFromOrganization();

        await unitOfWork.CommitAsync();

        return MapToDto(organization);
    }

    private static OrganizationResponseDto MapToDto(Organization organization)
    {
        return new OrganizationResponseDto
        (
            organization.Id.Value,
            organization.LegalName,
            organization.AlternativeName,
            organization.Address,
            organization.TaxNumber.Value,
            organization.Representatives.Select(r => new RepresentativeDto(r.Id.AsInt(), r.Name, r.Nationality,
                r.Email, r.PhoneNumber, r.Status)).ToList());
    }
}