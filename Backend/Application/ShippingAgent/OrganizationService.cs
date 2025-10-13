namespace Application.ShippingAgent;

using Domain.ShippingAgent;
using Domain.Common;
using ShippingAgent.Dtos;

public class OrganizationService(
    IOrganizationRepository organizationRepository,
    IRepresentativeRepository representativeRepository) : IOrganizationService
{
    public async Task<List<OrganizationResponseDto>> GetOrganizations()
    {
        var organizations = await organizationRepository.GetOrganizations();

        return organizations.Select(o => new OrganizationResponseDto
        (
            o.Id,
            o.LegalName,
            o.AlternativeName,
            o.Address,
            o.TaxNumber.Value,
            o.Representatives.Select(r =>
                new RepresentativeDto(r.CitizenId, r.Name, r.Nationality, r.Email, r.PhoneNumber, r.Status)).ToList()
        )).ToList();
        
    }

    public async Task<OrganizationResponseDto> GetOrganizationById(string id)
    {
        var result = await organizationRepository.GetOrganizationById(id);
        if (result == null) throw new NotFoundHttpException("Organization not found");

        return new OrganizationResponseDto
        (
            result.Id,
            result.LegalName,
            result.AlternativeName,
            result.Address,
            result.TaxNumber.Value,
            result.Representatives.Select(r =>
                new RepresentativeDto(r.CitizenId, r.Name, r.Nationality, r.Email, r.PhoneNumber, r.Status)).ToList()
            );
    }

    public async Task<Organization?> RegisterOrganization(CreateOrganizationDto newOrganization)
    {
        var exists = await organizationRepository.OrganizationExists(newOrganization.LegalName,
            newOrganization.AlternativeName, new TaxNumber(newOrganization.TaxNumber));
        if (exists)
            throw new ConflictHttpException(
                "Organization with the same legal name, alternative name or tax number already exists");

        var representative = await representativeRepository.GetRepresentativeById(newOrganization.RepresentativeId);
        if (representative == null)
            throw new NotFoundHttpException("Representative not found");

        var representatives = new List<Representative> { representative };

        var organization = new Organization(
            newOrganization.Id,
            newOrganization.LegalName,
            newOrganization.AlternativeName,
            new Address(
                newOrganization.Street,
                newOrganization.City,
                newOrganization.Country),
            new TaxNumber(newOrganization.TaxNumber),
            representatives);

        await organizationRepository.RegisterOrganization(organization);
        return organization;
    }

    public async Task<OrganizationResponseDto?> UpdateOrganization(string id, UpdateOrganizationDto dto)
    {
        var organization = await organizationRepository.GetOrganizationById(id);
        if (organization == null) throw new NotFoundHttpException("Organization not found");

        var exists = await organizationRepository.OrganizationExists(id, dto.LegalName, dto.AlternativeName,
            new TaxNumber(dto.TaxNumber));
        if (exists)
            throw new ConflictHttpException(
                "Organization with the same legal name, alternative name or tax number already exists");

        organization.LegalName = dto.LegalName;
        organization.AlternativeName = dto.AlternativeName;
        organization.Address = new Address(
            dto.Street,
            dto.City,
            dto.Country);
        organization.TaxNumber = new TaxNumber(dto.TaxNumber);

        await organizationRepository.SaveChangesAsync();

        return new OrganizationResponseDto(
            organization.Id,
            organization.LegalName,
            organization.AlternativeName,
            organization.Address,
            organization.TaxNumber.Value,
            organization.Representatives.Select(r => new RepresentativeDto(r.CitizenId, r.Name, r.Nationality,
                r.Email, r.PhoneNumber, r.Status)).ToList());
    }

    public async Task<OrganizationResponseDto?> AddRepresentativeToOrganization(string id, int representativeId)
    {
        var organization = await organizationRepository.GetOrganizationById(id);
        if (organization == null) throw new NotFoundHttpException("Organization not found");

        var representative = await representativeRepository.GetRepresentativeById(representativeId);
        if (representative == null)
            throw new NotFoundHttpException("Representative not found");

        organization.AddRepresentative(representative);
        representative.AssignToOrganization(organization);

        await organizationRepository.SaveChangesAsync();
        await representativeRepository.SaveChangesAsync();

        return new OrganizationResponseDto(
            organization.Id,
            organization.LegalName,
            organization.AlternativeName,
            organization.Address,
            organization.TaxNumber.Value,
            organization.Representatives.Select(r => new RepresentativeDto(r.CitizenId, r.Name, r.Nationality,
                r.Email, r.PhoneNumber, r.Status)).ToList());
    }
}