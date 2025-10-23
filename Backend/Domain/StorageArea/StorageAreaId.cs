namespace Domain.StorageArea;

using Domain.Shared;

public sealed class StorageAreaId : EntityId
{
    public StorageAreaId(Guid value) : base(value) { }

    public StorageAreaId(string value) : base(value) { }

    protected override object createFromString(string text)
    {
        return Guid.Parse(text);
    }

    public override string AsString()
    {
        return ((Guid)ObjValue).ToString();
    }

    public static StorageAreaId NewId() => new(Guid.NewGuid());
}
