using System.Text.RegularExpressions;

namespace Backend.Domain.Staff
{
    public class Email
    {
    public string? Value { get; set; }

        // Parameterless constructor for EF Core
        public Email() { }

        public Email(string value)
        {
            if (string.IsNullOrWhiteSpace(value) || !Regex.IsMatch(value, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
                throw new ArgumentException("Invalid email format");
            Value = value;
        }

    public override string ToString() => Value ?? string.Empty;
    }
}