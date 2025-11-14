namespace Domain.Auth;

using Domain.Shared;

public class UserCredentialId : EntityId
{
    public UserCredentialId(Guid value) : base(value)
    {
    }

    public UserCredentialId(string value) : base(value)
    {
    }

    public static UserCredentialId Create()
    {
        return new UserCredentialId(Guid.NewGuid());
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

    public Guid AsGuid() => (Guid)base.ObjValue;
}
