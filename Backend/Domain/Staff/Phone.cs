using System.Text.RegularExpressions;

namespace Backend.Domain.Staff
{
    public class Phone
    {
        public string? Value { get; set; }

        // Parameterless constructor for EF Core
        public Phone() { }

        public Phone(string value)
        {
            if (string.IsNullOrWhiteSpace(value) || !Regex.IsMatch(value, @"^[+]?\d{9,15}$"))
                throw new ArgumentException("Invalid phone format");
            Value = value;
        }

        public override string ToString() => Value ?? string.Empty;
    }
}