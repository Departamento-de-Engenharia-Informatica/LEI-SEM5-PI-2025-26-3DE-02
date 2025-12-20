using Domain.Shared;

namespace Domain.PrivacyPolicy;

public class PrivacyPolicyId : EntityId
{
    public PrivacyPolicyId(int value) : base(value) { }
    public PrivacyPolicyId(string value) : base(value) { }

    protected override object createFromString(string text)
    {
        return int.Parse(text);
    }

    public override string AsString()
    {
        return ((int)ObjValue).ToString();
    }

    public int AsInt() => (int)ObjValue;
}
