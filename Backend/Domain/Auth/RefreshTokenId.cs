namespace Domain.Auth;

using Domain.Shared;

public class RefreshTokenId : EntityId
{
    public RefreshTokenId(Guid value) : base(value)
    {
    }

    public RefreshTokenId(string value) : base(value)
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

    public static RefreshTokenId Create()
    {
        return new RefreshTokenId(Guid.NewGuid());
    }

    public static RefreshTokenId CreateExisting(Guid value)
    {
        return new RefreshTokenId(value);
    }
}
