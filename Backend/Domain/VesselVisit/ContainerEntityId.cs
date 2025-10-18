using Domain.Shared;

namespace Domain.VesselVisit;

public class ContainerEntityId : EntityId
{
    public ContainerEntityId(int value) : base(value)
    {
    }

    public ContainerEntityId(string value) : base(value)
    {
    }

    protected override object createFromString(string text)
    {
        return int.Parse(text);
    }

    public override string AsString()
    {
        return ((int)ObjValue).ToString();
    }

    public int AsInt()
    {
        return (int)ObjValue;
    }
}

