namespace Domain.ShippingAgent;

using Shared;
using System.Text.RegularExpressions;

public class OrganizationId(string value) : EntityId(value)
{
    private static readonly Regex ValidPattern = new ("^[A-Za-z0-9]+$", RegexOptions.Compiled);

    protected override object createFromString(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Organization Id can not be empty.", nameof(text));

        return !ValidPattern.IsMatch(text) ? 
            throw new ArgumentException("Organization Id must be an Alphanumeric code (max. length 10).", nameof(text)) 
            : text.ToUpperInvariant();
    }

    public override string AsString()
    {
        return (string)ObjValue;
    }

    public override string ToString()
    {
        return Value;
    }
    
    public static OrganizationId New()
    {
        var code = $"ORG-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..5].ToUpper()}";
        return new OrganizationId(code);
    }
}