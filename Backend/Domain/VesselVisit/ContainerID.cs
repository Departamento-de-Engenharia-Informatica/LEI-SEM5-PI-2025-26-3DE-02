using System.Text.RegularExpressions;

namespace Domain.VesselVisit;

public class ContainerID : IEquatable<ContainerID>
{
    private static readonly Regex Iso6346Pattern = new Regex(@"^[A-Z]{3}U\d{6}\d$", RegexOptions.Compiled);
    
    public string Value { get; private set; }
    
    private ContainerID() { }
    
    public ContainerID(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("Container ID cannot be null or empty.", nameof(value));

        var upperValue = value.Trim().ToUpperInvariant();
        
        if (!Iso6346Pattern.IsMatch(upperValue))
            throw new ArgumentException(
                "Container ID must comply with ISO 6346 format: 3 letters + 'U' + 6 digits + 1 check digit (e.g., MSKU3881445).",
                nameof(value));

        Value = upperValue;
    }
    
    public override bool Equals(object? obj)
    {
        return Equals(obj as ContainerID);
    }

    public bool Equals(ContainerID? other)
    {
        if (other is null) return false;
        if (ReferenceEquals(this, other)) return true;
        return Value == other.Value;
    }

    public override int GetHashCode()
    {
        return Value.GetHashCode();
    }

    public override string ToString()
    {
        return Value;
    }

    public static bool operator ==(ContainerID? left, ContainerID? right)
    {
        return Equals(left, right);
    }

    public static bool operator !=(ContainerID? left, ContainerID? right)
    {
        return !Equals(left, right);
    }
}

