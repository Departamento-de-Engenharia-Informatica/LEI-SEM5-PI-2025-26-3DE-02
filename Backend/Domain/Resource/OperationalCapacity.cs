namespace Domain.Resource;

public abstract record OperationalCapacity
{
    public abstract string GetDescription();

    public override string ToString() => GetDescription();

}