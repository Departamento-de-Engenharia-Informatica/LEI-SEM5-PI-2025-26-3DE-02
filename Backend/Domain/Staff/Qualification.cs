namespace Domain.Staff;

using Shared;

public class Qualification : Entity<QualificationId>
{
    public string Code { get; private set; } = null!;
    public string Name { get; private set; } = null!;
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    // Parameterless constructor for EF
    private Qualification() { }

    public Qualification(string code, string name)
    {
        Validate(code, name);
        Id = new QualificationId(Guid.NewGuid());
        Code = code;
        Name = name;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Update(string code, string name)
    {
        Validate(code, name);
        Code = code;
        Name = name;
        UpdatedAt = DateTime.UtcNow;
    }

    private static void Validate(string code, string name)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Code is required", nameof(code));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));
    }
}