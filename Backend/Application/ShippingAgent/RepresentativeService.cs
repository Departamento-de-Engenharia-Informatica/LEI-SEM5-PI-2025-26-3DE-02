using Domain.ShippingAgent;
using Domain.Common;
using Domain.Shared;
using Domain.Auth;
using Application.ShippingAgent.Dtos;
namespace Application.ShippingAgent;

public class RepresentativeService(
    IRepresentativeRepository representativeRepository,
    IUserRepository userRepository,
    IUnitOfWork unitOfWork) : IRepresentativeService
{
    public async Task<List<RepresentativeResponseDto>> GetRepresentatives()
    {
        var representative = await representativeRepository.GetAllAsync();
        return representative.Select(MapToDto).ToList();
    }
    
    public async Task<RepresentativeResponseDto> GetRepresentativeById(CitizenId id)
    {
        var result = await representativeRepository.GetByIdAsync(id);
        return result == null ? throw new NotFoundHttpException("Representative not found") : MapToDto(result);
    }
    
    public async Task<RepresentativeResponseDto?> RegisterRepresentative(CreateRepresentativeDto newRepresentative)
    {
        var exists = await representativeRepository.RepresentativeExists(new CitizenId(newRepresentative.CitizenId), new Email(newRepresentative.Email), new Phone(newRepresentative.Phone));
        if (exists) throw new ConflictHttpException("Representative with the same citizen ID, email or phone number already exists");

        OrganizationId? organizationId = null;
        if (!string.IsNullOrWhiteSpace(newRepresentative.ShippingAgentOrganizationId))
        {
            organizationId = new OrganizationId(newRepresentative.ShippingAgentOrganizationId);
        }
        
        // Check if a user with this email exists, if not create an inactive one
        var user = await userRepository.GetByEmailAsync(newRepresentative.Email);
        UserId? userId = null;
        
        if (user == null)
        {
            // Create an inactive user with ShippingAgent role
            user = new User(
                new UserId(Guid.NewGuid()),
                newRepresentative.Email,
                newRepresentative.Name,
                Role.ShippingAgent,
                isActive: false);
            user = await userRepository.AddAsync(user);
            userId = user.Id;
        }
        else
        {
            userId = user.Id;
        }
        
        var representative = new Representative(
            new CitizenId(newRepresentative.CitizenId),
            newRepresentative.Name,
            newRepresentative.Nationality,
            new Email(newRepresentative.Email),
            new Phone(newRepresentative.Phone),
            organizationId,
            userId);

        await representativeRepository.AddAsync(representative);
        await unitOfWork.CommitAsync();

        var savedRepresentative = await representativeRepository.GetByIdAsync(representative.Id);
        return savedRepresentative == null ? throw new NotFoundHttpException("Representative not found") : MapToDto(savedRepresentative);
    }

    public async Task<RepresentativeResponseDto?> UpdateRepresentative(CitizenId id, UpdateRepresentativeDto dto)
    {
        var representative = await representativeRepository.GetByIdAsync(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");

        var exists = await representativeRepository.RepresentativeExists(id, new Email(dto.Email), new Phone(dto.Phone));
        if (exists) throw new ConflictHttpException("Representative with the same citizen ID, email or phone number already exists");
        
        // If email is changing, update the user link
        UserId? userId = representative.UserId;
        if (dto.Email != representative.Email.Value)
        {
            var user = await userRepository.GetByEmailAsync(dto.Email);
            if (user == null)
            {
                // Create an inactive user with ShippingAgent role
                user = new User(
                    new UserId(Guid.NewGuid()),
                    dto.Email,
                    dto.Name,
                    Role.ShippingAgent,
                    isActive: false);
                user = await userRepository.AddAsync(user);
            }
            userId = user.Id;
        }
        
        representative.Update(
            dto.Name,
            dto.Nationality,
            new Email(dto.Email),
            new Phone(dto.Phone),
            representative.ShippingAgentOrganizationId);
        
        if (userId != null)
        {
            representative.LinkToUser(userId);
        }
        
        await unitOfWork.CommitAsync();

        return MapToDto(representative);
    }
    
    public async Task<RepresentativeResponseDto?> ChangeCitizenId(CitizenId currentId, int newCitizenIdValue)
    {
        var representative = await representativeRepository.GetByIdAsync(currentId);
        if (representative == null) throw new NotFoundHttpException("Representative not found");

        var newCitizenId = new CitizenId(newCitizenIdValue);
        
        var existingWithNewId = await representativeRepository.GetByIdAsync(newCitizenId);
        if (existingWithNewId != null)
            throw new ConflictHttpException("Another representative with the target CitizenId already exists");
        
        var email = representative.Email;
        var phone = representative.PhoneNumber;
        var duplicateExists = await representativeRepository.RepresentativeExists(currentId, email, phone);
        if (duplicateExists)
            throw new ConflictHttpException("Representative with the same email or phone number already exists");
        
        var newRepresentative = new Representative(
            newCitizenId,
            representative.Name,
            representative.Nationality,
            representative.Email,
            representative.PhoneNumber,
            representative.ShippingAgentOrganizationId,
            representative.UserId);
        
        representativeRepository.Remove(representative);
        await unitOfWork.CommitAsync();
        
        await representativeRepository.AddAsync(newRepresentative);
        await unitOfWork.CommitAsync();

        var saved = await representativeRepository.GetByIdAsync(newCitizenId);
        return saved == null ? throw new NotFoundHttpException("Representative not found after change") : MapToDto(saved);
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> DeactivateRepresentative(CitizenId id)
    {
        var representative = await representativeRepository.GetByIdAsync(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.Status == RepresentativeStatus.Inactive) throw new ConflictHttpException("Representative is already inactive");
        representative.Deactivate();
        
        await unitOfWork.CommitAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.Id.AsInt(),
            representative.Name,
            representative.Status);
    }
    
    public async Task<ActivateDeactivateRepresentativeDto> ActivateRepresentative(CitizenId id)
    {
        var representative = await representativeRepository.GetByIdAsync(id);
        if (representative == null) throw new NotFoundHttpException("Representative not found");
        if (representative.Status == RepresentativeStatus.Active) throw new ConflictHttpException("Representative is already active");
        representative.Activate();
        
        await unitOfWork.CommitAsync();

        return new ActivateDeactivateRepresentativeDto(
            representative.Id.AsInt(),
            representative.Name,
            representative.Status);
    }

    private static RepresentativeResponseDto MapToDto(Representative representative)
    {
        return new RepresentativeResponseDto(
            representative.Id.AsInt(),
            representative.Name,
            representative.Nationality,
            representative.Email,
            representative.PhoneNumber,
            representative.Status,
            representative.ShippingAgentOrganization == null ? null : new OrganizationDto(
                representative.ShippingAgentOrganization.Id.Value,
                representative.ShippingAgentOrganization.LegalName,
                representative.ShippingAgentOrganization.AlternativeName,
                representative.ShippingAgentOrganization.Address,
                representative.ShippingAgentOrganization.TaxNumber.Value)
        );
    }
}