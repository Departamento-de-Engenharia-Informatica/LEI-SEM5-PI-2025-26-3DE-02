using System.Text.RegularExpressions;

namespace Domain.Resource;

public class ResourceCode : IEquatable<ResourceCode>
{
    private static readonly Regex Alphanumeric = new Regex("^[a-zA-Z0-9]*$", RegexOptions.Compiled);
    public string Value { get; private set; } = null!;

    private ResourceCode() { }

    public ResourceCode(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Resource code cannot be null or whitespace");

        if (!Alphanumeric.IsMatch(code))
            throw new ArgumentException("Resource code needs to be alpha numeric");

        if (code.Length > 50)
            throw new ArgumentException("Resource code needs to be less than 50");

        Value = code.Trim().ToUpperInvariant();
    }

    public override bool Equals(object? obj)
    {
        return Equals(obj as ResourceCode);
    }

    public bool Equals(ResourceCode? other)
    {
        return other != null && Value == other.Value;
    }

    public override int GetHashCode()
    {
        return Value.GetHashCode();
    }

    public override string ToString()
    {
        return Value;
    }

    public static implicit operator string?(ResourceCode? code)
    {
        return code?.Value;
    }

    public static explicit operator ResourceCode(string value)
    {
        return new ResourceCode(value);
    }
}