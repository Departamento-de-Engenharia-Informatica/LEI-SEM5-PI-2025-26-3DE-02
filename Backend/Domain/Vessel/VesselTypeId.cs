namespace Domain.Vessel;

using Shared;

public class VesselTypeId : EntityId
{
    public VesselTypeId(int value) : base(value)
    {
    }

    public VesselTypeId(string value) : base(value)
    {
    }

    override 
        protected object createFromString(string text)
    {
        return int.Parse(text);
    }

    override
        public string AsString()
    {
        return ((int)ObjValue).ToString();
    }

    public int AsInt()
    {
        return (int)ObjValue;
    }
}