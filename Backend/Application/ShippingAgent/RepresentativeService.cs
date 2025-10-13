using Domain.ShippingAgent;
using Domain.Common;
using Domain.Shared;
using Application.ShippingAgent.Dtos;
using System.Linq;
namespace Application.ShippingAgent;

public class RepresentativeService(IRepresentativeRepository representativeRepository) : IRepresentativeService
{
    public async Task<List<RepresentativeResponseDto>> GetRepresentatives()
    {
        var representative = await representativeRepository.GetRepresentatives();
        
        return representative.Select(r => new RepresentativeResponseDto(
            r.CitizenId,
            r.Name,
            r.Nationality,
            r.Email,
            r.PhoneNumber,
            r.Status,
            r.ShippingAgentOrganization == null ? null : new OrganizationDto(
                r.ShippingAgentOrganization.Id,
                r.ShippingAgentOrganization.LegalName,
                r.ShippingAgentOrganization.AlternativeName,
                r.ShippingAgentOrganization.Address,
                r.ShippingAgentOrganization.TaxNumber.Value)
        )).ToList();
    }
    
    public async Task<RepresentativeResponseDto> GetRepresentativeById(int id)
    {
        var result = await representativeRepository.GetRepresentativeById(id);
        if (result == null) throw new NotFoundHttpException("Representative not found");

        return new RepresentativeResponseDto(
            result.CitizenId,
            result.Name,
            result.Nationality,
            result.Email,
            result.PhoneNumber,
            result.Status,
            result.ShippingAgentOrganization == null ? null : new OrganizationDto(
                result.ShippingAgentOrganization.Id,
                result.ShippingAgentOrganization.LegalName,
                result.ShippingAgentOrganization.AlternativeName,
                result.ShippingAgentOrganization.Address,
                result.ShippingAgentOrganization.TaxNumber.Value)
        );
    }
    
    public async Task<Representative?> RegisterRepresentative(CreateRepresentativeDto newRepresentative)
    {
        var exists = await representativeRepository.RepresentativeExists(newRepresentative.CitizenId, new Email(newRepresentative.Email), new Phone(newRepresentative.Phone));
        if (exists) throw new ConflictHttpException("Representative with the same citizen ID, email or phone number already exists");

        var organizationId = string.IsNullOrWhiteSpace(newRepresentative.ShippingAgentOrganizationId) 
            ? null 
            : newRepresentative.ShippingAgentOrganizationId;
        
        var representative = new Representative(
            newRepresentative.CitizenId,
            newRepresentative.Name,
            newRepresentative.Nationality,
            new Email(newRepresentative.Email),
            new Phone(newRepresentative.Phone),
            organizationId);

        await representativeRepository.RegisterRepresentative(representative);

        return representative;
    }

    public async Task<RepresentativeResponseDto?> UpdateRepresentative(int id, UpdateRepresentativeDto dto)
    {
        var representative = await representativeRepository.GetRepresentativeById(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");

        var exists = await representativeRepository.RepresentativeExists(id, dto.CitizenId, new Email(dto.Email), new Phone(dto.Phone));
        if (exists) throw new ConflictHttpException("Representative with the same citizen ID, email or phone number already exists");
        
        representative.Update(
            dto.CitizenId,
            dto.Name,
            dto.Nationality,
            new Email(dto.Email),
            new Phone(dto.Phone),
            representative.ShippingAgentOrganizationId);
        
        await representativeRepository.SaveChangesAsync();

        return new RepresentativeResponseDto(
            representative.CitizenId,
            representative.Name,
            representative.Nationality,
            representative.Email,
            representative.PhoneNumber,
            representative.Status,
            representative.ShippingAgentOrganization == null ? null : new OrganizationDto(
                representative.ShippingAgentOrganization.Id,
                representative.ShippingAgentOrganization.LegalName,
                representative.ShippingAgentOrganization.AlternativeName,
                representative.ShippingAgentOrganization.Address,
                representative.ShippingAgentOrganization.TaxNumber.Value)
        );
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> DeactivateRepresentative(int id)
    {
        var representative = await representativeRepository.GetRepresentativeById(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");

        representative.Deactivate();
        
        await representativeRepository.SaveChangesAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.CitizenId,
            representative.Name,
            representative.Status);
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> ActivateRepresentative(int id)
    {
        var representative = await representativeRepository.GetRepresentativeById(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");

        representative.Activate();
        
        await representativeRepository.SaveChangesAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.CitizenId,
            representative.Name,
            representative.Status);
    }
}