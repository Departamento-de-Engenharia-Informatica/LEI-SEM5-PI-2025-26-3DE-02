namespace Domain.Staff;

using Shared;

/// <summary>
/// Representa uma qualificação (certificação/licença) válida para membros do staff.
/// </summary>
public class Qualification : Entity<QualificationId>
{
    public string Code { get; private set; } = null!;
    public string Name { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    // Parameterless constructor for EF
    private Qualification() { }

    /// <summary>
    /// Cria uma nova qualificação com código e nome obrigatórios.
    /// </summary>
    public Qualification(string code, string name)
    {
        Validate(code, name);
        Id = new QualificationId(Guid.NewGuid());
        Code = code;
        Name = name;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Actualiza os campos código e nome da qualificação.
    /// </summary>
    public void Update(string code, string name)
    {
        Validate(code, name);
        Code = code;
        Name = name;
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Valida os parâmetros usados na criação/actualização de uma qualificação.
    /// Lança ArgumentException se algum campo obrigatório estiver ausente.
    /// </summary>
    private static void Validate(string code, string name)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Code is required", nameof(code));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
    }
}