namespace Domain.Resource;

public class GenericCapacity : OperationalCapacity
{
    public string Description { get; private set; } = null!;

    private GenericCapacity() { }

    public GenericCapacity(string description)
    {
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Capacity description cannot be empty.");

        if (description.Length > 200)
            throw new ArgumentException("Capacity description cannot exceed 200 characters.");

        Description = description.Trim();
    }

    public override string GetDescription() => Description;

    public override bool Equals(OperationalCapacity? other)
    {
        return other is GenericCapacity generic && Description == generic.Description;
    }

    public override int GetHashCode() => Description.GetHashCode();
}