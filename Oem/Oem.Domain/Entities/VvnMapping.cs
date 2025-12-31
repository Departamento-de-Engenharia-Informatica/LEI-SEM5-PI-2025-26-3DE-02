namespace Oem.Domain.Entities;

public class VvnMapping
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string ExternalVesselId { get; set; } = string.Empty;
    public Guid VvnId { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}