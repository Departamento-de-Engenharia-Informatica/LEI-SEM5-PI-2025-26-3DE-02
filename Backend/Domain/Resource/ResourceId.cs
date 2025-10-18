using Domain.Shared;

namespace Domain.Resource;

public class ResourceId : EntityId
{
    public ResourceId(int value) : base(value)
    {
    }

    public ResourceId(string value) : base(value)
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

