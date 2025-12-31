namespace Oem.Application.Contracts.Dtos;

public record AuditEntryDto
{
    public Guid Id { get; init; }
    public Guid EntityId { get; init; }
    public string EntityType { get; init; } = string.Empty;
    public string Action { get; init; } = string.Empty;
    public string ActorId { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; }
    public string Metadata { get; init; } = string.Empty;
}
