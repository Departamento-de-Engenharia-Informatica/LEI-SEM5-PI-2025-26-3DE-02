using Domain.Shared;

namespace Domain.Staff;

public sealed class StaffMemberId : EntityId, IEquatable<StaffMemberId>
{
    private StaffMemberId() : base(string.Empty) { }

    public StaffMemberId(string value) : base(value)
    {
        if (string.IsNullOrWhiteSpace(value)) throw new ArgumentException("Id is required", nameof(value));
    }

    public override string AsString() => ObjValue?.ToString() ?? string.Empty;

    protected override object createFromString(string text) => text;

    public static implicit operator string(StaffMemberId id) => id is null ? string.Empty : id.AsString();
    public static implicit operator StaffMemberId(string v) => new StaffMemberId(v);

    public bool Equals(StaffMemberId? other) => other is not null && AsString() == other.AsString();
    public override bool Equals(object? obj) => obj is StaffMemberId s && Equals(s);
    public override int GetHashCode() => AsString().GetHashCode(StringComparison.Ordinal);
}
