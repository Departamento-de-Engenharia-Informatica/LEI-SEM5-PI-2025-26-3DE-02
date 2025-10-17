namespace Domain.Resource;

public record GenericCapacity : OperationalCapacity
{
    public string Description { get; }

    public GenericCapacity(string description)
    {
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Capacity description cannot be empty.");

        if (description.Length > 200)
            throw new ArgumentException("Capacity description cannot exceed 200 characters.");

        Description = description.Trim();
    }

    public override string GetDescription() => Description;
}