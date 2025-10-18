using Domain.Shared;

namespace Domain.VesselVisit;

public class VesselVisitId : EntityId
{
    public VesselVisitId(int value) : base(value)
    {
    }

    public VesselVisitId(string value) : base(value)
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

