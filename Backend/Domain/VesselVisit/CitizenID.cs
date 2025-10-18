using System.Text.RegularExpressions;
using Domain.Shared;

namespace Domain.VesselVisit;

public class CitizenID : IValueObject
{
    private static readonly Regex Alphanumeric = new Regex("^[a-zA-Z0-9]*$", RegexOptions.Compiled);
    public string Value { get; private set; }
    
    private CitizenID() { }
    
    public CitizenID(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Citizen id code cannot be null or whitespace");

        if (!Alphanumeric.IsMatch(code))
            throw new ArgumentException("Citizen id needs to be alpha numeric");

        if (code.Length > 20)
            throw new ArgumentException("Resource code needs to be less than 20");

        Value = code.Trim().ToUpperInvariant();
    }

    public override string ToString()
    {
        return Value;
    }

    public static implicit operator string?(CitizenID? code)
    {
        return code?.Value;
    }

    public static explicit operator CitizenID(string value)
    {
        return new CitizenID(value);
    }
    
    public override bool Equals(object? obj)
    {
        if (obj is CitizenID other)
            return Value == other.Value;
        return false;
    }
    
    public override int GetHashCode()
    {
        return Value?.GetHashCode() ?? 0;
    }
}