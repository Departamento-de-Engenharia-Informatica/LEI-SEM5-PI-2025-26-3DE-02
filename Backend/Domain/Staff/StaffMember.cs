namespace Domain.Staff;
using Domain.Shared;

/// <summary>
/// Estado operacional de um membro do staff.
/// </summary>
public enum StaffStatus
{
    AVAILABLE,
    UNAVAILABLE,
    INACTIVE
}

/// <summary>
/// Representa um membro do staff como agregado de domínio.
/// Contém dados identificadores, contactos, qualificações, janela operacional e estado.
/// </summary>
public class StaffMember : Domain.Shared.Entity<StaffMemberId>, IAggregateRoot
{
    // Id is inherited from Entity<StaffMemberId>
    public string? ShortName { get; private set; }
    public Domain.Shared.Email? Email { get; private set; }
    public Domain.Shared.Phone? Phone { get; private set; }
    public List<string>? Qualifications { get; private set; } // List of QualificationIds
    public OperationalWindow? OperationalWindow { get; private set; }
    public StaffStatus Status { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    // Audit trail for status changes
    public List<StatusChangeHistory>? StatusChangeHistory { get; private set; }

    // Parameterless constructor for EF Core
    protected StaffMember() { }

    /// <summary>
    /// Cria um novo StaffMember com Id tipado e dados obrigatórios.
    /// </summary>
    public StaffMember(StaffMemberId id, string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
    {
        if (id is null) throw new ArgumentNullException(nameof(id));
        if (string.IsNullOrWhiteSpace(shortName)) throw new ArgumentException("ShortName is required");
        Id = id;
        ShortName = shortName;
        Email = email ?? throw new ArgumentNullException(nameof(email));
        Phone = phone ?? throw new ArgumentNullException(nameof(phone));
        Qualifications = new List<string>(qualifications ?? new List<string>());
        OperationalWindow = operationalWindow ?? throw new ArgumentNullException(nameof(operationalWindow));
        Status = StaffStatus.AVAILABLE;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        StatusChangeHistory = new List<StatusChangeHistory> { new StatusChangeHistory(Status, CreatedAt) };
    }

    /// <summary>
    /// Construtor de conveniência que aceita Id como string e converte para <see cref="StaffMemberId"/>.
    /// </summary>
    public StaffMember(string id, string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
        : this(new StaffMemberId(id), shortName, email, phone, qualifications, operationalWindow)
    {
    }

    /// <summary>
    /// Actualiza os dados do StaffMember (nome, contactos, qualificações e janela operacional).
    /// </summary>
    public void Update(string shortName, Domain.Shared.Email email, Domain.Shared.Phone phone, List<string> qualifications, OperationalWindow operationalWindow)
    {
        ShortName = shortName;
        Email = email;
        Phone = phone;
        Qualifications = new List<string>(qualifications);
        OperationalWindow = operationalWindow;
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Marca o StaffMember como inactivo e regista o histórico de alteração de estado.
    /// </summary>
    public void Deactivate()
    {
        if (Status != StaffStatus.INACTIVE)
        {
            Status = StaffStatus.INACTIVE;
            UpdatedAt = DateTime.UtcNow;
            if (StatusChangeHistory != null)
                StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
        }
    }

    /// <summary>
    /// Reativa um StaffMember previamente inactivo e regista o histórico de alteração de estado.
    /// </summary>
    public void Reactivate()
    {
        if (Status == StaffStatus.INACTIVE)
        {
            Status = StaffStatus.AVAILABLE;
            UpdatedAt = DateTime.UtcNow;
            if (StatusChangeHistory != null)
                StatusChangeHistory.Add(new StatusChangeHistory(Status, UpdatedAt));
        }
    }
}

/// <summary>
/// Registo histórico de alterações de estado de um <see cref="StaffMember"/>.
/// </summary>
public class StatusChangeHistory
{
    public StaffStatus Status { get; private set; }
    public DateTime ChangedAt { get; private set; }

    protected StatusChangeHistory() { }

    /// <summary>
    /// Cria um novo histórico com estado e timestamp da mudança.
    /// </summary>
    public StatusChangeHistory(StaffStatus status, DateTime changedAt)
    {
        Status = status;
        ChangedAt = changedAt;
    }
}