using Domain.Shared;

namespace Domain.VesselVisit;

public class VesselVisitDecisionId : EntityId
{
    public VesselVisitDecisionId(int value) : base(value)
    {
    }

    public VesselVisitDecisionId(string value) : base(value)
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

