using System.Text.RegularExpressions;
using Domain.Shared;

namespace Domain.VesselVisit;

public class ContainerID : IValueObject
{
    private static readonly Regex Alphanumeric = new Regex("^[a-zA-Z0-9]*$", RegexOptions.Compiled);
    public string Value { get; private set; }
    
    private ContainerID() { }
    
    public ContainerID(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Container ID cannot be null or whitespace");

        if (!Alphanumeric.IsMatch(code))
            throw new ArgumentException("Container ID needs to be alphanumeric");

        if (code.Length > 20)
            throw new ArgumentException("Container ID needs to be less than 20 characters");

        Value = code.Trim().ToUpperInvariant();
    }

    public override string ToString()
    {
        return Value;
    }

    public static implicit operator string?(ContainerID? code)
    {
        return code?.Value;
    }

    public static explicit operator ContainerID(string value)
    {
        return new ContainerID(value);
    }
    
    public override bool Equals(object? obj)
    {
        if (obj is ContainerID other)
            return Value == other.Value;
        return false;
    }
    
    public override int GetHashCode()
    {
        return Value?.GetHashCode() ?? 0;
    }
}

