namespace Domain.Auth;

using Domain.Shared;

public class UserId : EntityId
{
    public UserId(Guid value) : base(value)
    {
    }

    public UserId(String value) : base(value)
    {
    }

    protected override Object createFromString(String text)
    {
        return new Guid(text);
    }

    public override String AsString()
    {
        Guid obj = (Guid)base.ObjValue;
        return obj.ToString();
    }

    public Guid AsGuid()
    {
        return (Guid)base.ObjValue;
    }
}
