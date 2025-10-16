using Domain.ShippingAgent;
using Domain.Common;
using Domain.Shared;
using Application.ShippingAgent.Dtos;
namespace Application.ShippingAgent;

public class RepresentativeService(
    IRepresentativeRepository representativeRepository,
    IUnitOfWork unitOfWork) : IRepresentativeService
{
    public async Task<List<RepresentativeResponseDto>> GetRepresentatives()
    {
        var representative = await representativeRepository.GetRepresentatives();
        return representative.Select(MapToDto).ToList();
    }
    
    public async Task<RepresentativeResponseDto> GetRepresentativeById(int id)
    {
        var result = await representativeRepository.GetRepresentativeById(id);
        return result == null ? throw new NotFoundHttpException("Representative not found") : MapToDto(result);
    }
    
    public async Task<RepresentativeResponseDto?> RegisterRepresentative(CreateRepresentativeDto newRepresentative)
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
        await unitOfWork.CommitAsync();

        var savedRepresentative = await representativeRepository.GetRepresentativeById(representative.Id);
        return savedRepresentative == null ? throw new NotFoundHttpException("Representative not found") : MapToDto(savedRepresentative);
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
        
        await unitOfWork.CommitAsync();

        return MapToDto(representative);
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> DeactivateRepresentative(int id)
    {
        var representative = await representativeRepository.GetRepresentativeById(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.Status == RepresentativeStatus.Inactive) throw new ConflictHttpException("Representative is already inactive");
        representative.Deactivate();
        
        await unitOfWork.CommitAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.CitizenId,
            representative.Name,
            representative.Status);
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> ActivateRepresentative(int id)
    {
        var representative = await representativeRepository.GetRepresentativeById(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.Status == RepresentativeStatus.Active) throw new ConflictHttpException("Representative is already active");
        representative.Activate();
        
        await unitOfWork.CommitAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.CitizenId,
            representative.Name,
            representative.Status);
    }

    private static RepresentativeResponseDto MapToDto(Representative representative)
    {
        return new RepresentativeResponseDto(
            representative.Id,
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
}