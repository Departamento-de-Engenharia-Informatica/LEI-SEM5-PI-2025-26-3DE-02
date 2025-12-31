namespace Oem.Domain.Entities;

public class AuditEntry
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid EntityId { get; init; }
    public string EntityType { get; init; } = string.Empty;
    public string Action { get; init; } = string.Empty;
    public string ActorId { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public string Metadata { get; init; } = string.Empty;
}
