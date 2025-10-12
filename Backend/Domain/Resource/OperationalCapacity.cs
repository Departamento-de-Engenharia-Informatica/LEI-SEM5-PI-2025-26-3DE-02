namespace Domain.Resource;

public abstract class OperationalCapacity : IEquatable<OperationalCapacity>
{
    public abstract string GetDescription();

    public override string ToString() => GetDescription();

    public abstract bool Equals(OperationalCapacity? other);

    public override bool Equals(object? obj)
    {
        return Equals(obj as OperationalCapacity);
    }

    public abstract override int GetHashCode();

}