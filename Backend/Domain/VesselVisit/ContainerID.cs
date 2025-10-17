using System.Text.RegularExpressions;

namespace Domain.VesselVisit;

public record ContainerID
{
    private static readonly Regex Iso6346Pattern = new Regex(@"^[A-Z]{3}U\d{6}\d$", RegexOptions.Compiled);
    
    public string Value { get; }
    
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

    public override string ToString()
    {
        return Value;
    }
}
