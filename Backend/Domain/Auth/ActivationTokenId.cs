namespace Domain.Auth;

using Domain.Shared;

public class ActivationTokenId : EntityId
{
    public ActivationTokenId(Guid value) : base(value)
    {
    }

    public ActivationTokenId(string value) : base(value)
    {
    }

    protected override object createFromString(string text)
    {
        return new Guid(text);
    }

    public override string AsString()
    {
        Guid obj = (Guid)base.ObjValue;
        return obj.ToString();
    }

    public Guid AsGuid()
    {
        return (Guid)base.ObjValue;
    }

    public static ActivationTokenId Create()
    {
        return new ActivationTokenId(Guid.NewGuid());
    }

    public static ActivationTokenId CreateExisting(Guid value)
    {
        return new ActivationTokenId(value);
    }
}
