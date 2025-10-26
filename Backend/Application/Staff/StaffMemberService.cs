using Domain.Staff;
using Domain.Shared;
using Domain.Common;

namespace Application.Staff;

/// <summary>
/// Serviço de aplicação que expõe operações de StaffMember (registo, atualização e pesquisa).
/// Encapsula regras de aplicação e coordena repositório e unidade de trabalho.
/// </summary>
public class StaffMemberService : IStaffMemberService
{
    private readonly IStaffMemberRepository _repository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly QualificationService _qualificationService;

    /// <summary>
    /// Cria o serviço de StaffMember com as dependências necessárias.
    /// </summary>
    public StaffMemberService(IStaffMemberRepository repository, IUnitOfWork unitOfWork, QualificationService qualificationService)
    {
        _repository = repository;
        _unitOfWork = unitOfWork;
        _qualificationService = qualificationService;
    }

    /// <summary>
    /// Regista um novo StaffMember com Id tipado e retorna a entidade criada.
    /// </summary>
    public async Task<StaffMember> RegisterStaffMemberAsync(
        Domain.Staff.StaffMemberId id, 
        string shortName, 
        Domain.Shared.Email email, 
        Domain.Shared.Phone phone,
        List<string> qualifications,
        OperationalWindow operationalWindow)
    {
        // Prevent duplicate IDs
        var existing = await _repository.FindByIdAsync(id);
        if (existing != null)
            throw new Domain.Common.ConflictHttpException("Duplicate mecanographic number");

        // Prevent duplicate email
        if (await _repository.ExistsByEmailAsync(email))
            throw new Domain.Common.ConflictHttpException("Email already in use");

        // Prevent duplicate phone
        if (await _repository.ExistsByPhoneAsync(phone))
            throw new Domain.Common.ConflictHttpException("Phone number already in use");

        // Validate qualification codes exist before creating the staff member
        var safeQualifications = qualifications ?? new List<string>();
        await _qualificationService.ValidateQualificationCodesExistAsync(safeQualifications);

        var staff = new StaffMember(id, shortName, email, phone, safeQualifications, operationalWindow);
        await _repository.SaveAsync(staff);
        await _unitOfWork.CommitAsync();
        return staff;
    }

    /// <summary>
    /// Actualiza um StaffMember existente e retorna a entidade atualizada.
    /// </summary>
    public async Task<StaffMember> UpdateStaffMemberAsync(Domain.Staff.StaffMemberId id, string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone,
        List<string> qualifications, OperationalWindow operationalWindow)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Domain.Common.NotFoundHttpException("Staff member not found");

        // Prevent duplicate email (excluding current staff member)
        if (await _repository.ExistsByEmailAsync(email, id))
            throw new Domain.Common.ConflictHttpException("Email already in use by another staff member");

        // Prevent duplicate phone (excluding current staff member)
        if (await _repository.ExistsByPhoneAsync(phone, id))
            throw new Domain.Common.ConflictHttpException("Phone number already in use by another staff member");

    // Validate qualification codes exist
    var safeQualifications = qualifications ?? new List<string>();
    await _qualificationService.ValidateQualificationCodesExistAsync(safeQualifications);

    staff.Update(shortName, email, phone, safeQualifications, operationalWindow);
        await _repository.UpdateAsync(staff);
        await _unitOfWork.CommitAsync();
        return staff;
    }

    /// <summary>
    /// Desativa um StaffMember (altera estado para INACTIVE) e persiste a alteração.
    /// </summary>
    public async Task DeactivateStaffMemberAsync(Domain.Staff.StaffMemberId id)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Domain.Common.NotFoundHttpException("Staff member not found");
        staff.Deactivate();
        await _repository.UpdateAsync(staff);
        await _unitOfWork.CommitAsync();
    }

    /// <summary>
    /// Reativa um StaffMember anteriormente desativado.
    /// </summary>
    public async Task ReactivateStaffMemberAsync(Domain.Staff.StaffMemberId id)
    {
        var staff = await _repository.FindByIdAsync(id);
        if (staff == null)
            throw new Domain.Common.NotFoundHttpException("Staff member not found");
        staff.Reactivate();
        await _repository.UpdateAsync(staff);
        await _unitOfWork.CommitAsync();
    }

    /// <summary>
    /// Obtém um StaffMember por id tipado, ou null se não existir.
    /// </summary>
    public async Task<StaffMember?> GetStaffMemberByIdAsync(Domain.Staff.StaffMemberId id)
    {
        return await _repository.FindByIdAsync(id);
    }

    /// <summary>
    /// Pesquisa membros do staff com base no filtro fornecido.
    /// </summary>
    public async Task<IEnumerable<StaffMember>> SearchStaffMembersAsync(StaffMemberFilter filter)
    {
        return await _repository.FindAllAsync(filter);
    }

    // Convenience overloads that accept DTOs (keeps controller thin)
    /// <summary>
    /// Regista um StaffMember a partir de um DTO (conveniência para controladores).
    /// </summary>
    public async Task<StaffMember> RegisterStaffMemberAsync(Application.Staff.Dtos.CreateStaffMemberDto dto)
    {
        // Convert dto.Id (string) to StaffMemberId
        var id = new Domain.Staff.StaffMemberId(dto.Id);

        // Prevent duplicate IDs
        var existing = await _repository.FindByIdAsync(id);
        if (existing != null)
            throw new ConflictHttpException("Duplicate mecanographic number");

        var staff = new StaffMember(
            id,
            dto.ShortName,
            new Domain.Shared.Email(dto.Email),
            new Domain.Shared.Phone(dto.Phone),
            dto.Qualifications ?? new List<string>(),
            new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour)
        );
    // Validate qualifications exist before saving
    await _qualificationService.ValidateQualificationCodesExistAsync(dto.Qualifications ?? new List<string>());
        await _repository.SaveAsync(staff);
        await _unitOfWork.CommitAsync();
        return staff;
    }

    // Note: callers should use the typed overloads. Controllers convert incoming route string ids to StaffMemberId.
}