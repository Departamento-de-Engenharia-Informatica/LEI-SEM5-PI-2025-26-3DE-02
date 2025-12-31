namespace Oem.Domain.Entities;

public class Resource
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string ExternalId { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string Metadata { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}