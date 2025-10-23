namespace Domain.Staff;

using Shared;

public class QualificationId : EntityId
{
    public QualificationId(System.Guid value) : base(value)
    {
    }

    public QualificationId(string value) : base(value)
    {
    }

    protected override object createFromString(string text)
    {
        return System.Guid.Parse(text);
    }

    public override string AsString()
    {
        return ((System.Guid)ObjValue).ToString();
    }
}
 