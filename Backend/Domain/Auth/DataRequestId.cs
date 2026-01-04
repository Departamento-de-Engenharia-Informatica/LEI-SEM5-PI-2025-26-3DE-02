namespace Domain.Auth;

using Domain.Shared;
using System.Text.Json.Serialization;

public class DataRequestId : EntityId
{
    [JsonConstructor]
    public DataRequestId(Guid value) : base(value)
    {
    }

    public DataRequestId(string value) : base(value)
    {
    }

    protected override object createFromString(string text)
    {
        return new Guid(text);
    }

    public override string AsString()
    {
        return ((Guid)ObjValue).ToString();
    }
}
