using System.ComponentModel.DataAnnotations;
using Domain.Shared;

namespace Domain.Vessel
{
    public class Imo : EntityId
    {
        [Range(100000, 999999, ErrorMessage = "Number must have exactly 6 digits")]
        private int Number { get; }
        private int CheckDigit { get; init; }

        public new string Value => $"IMO {Number}{CheckDigit}";
        
        public Imo(int number) : base(number)
        {
            if (number < 100000 || number > 999999)
                throw new ArgumentException("IMO number must have exactly 6 digits", nameof(number));

            Number = number;
            CheckDigit = CalculateCheckDigit(number);
        }
        
        public Imo(string value) : base(value)
        {
            var imo = FromString(value);
            Number = imo.Number;
            CheckDigit = imo.CheckDigit;
        }
        
        private static int CalculateCheckDigit(int number)
        {
            var digits = number.ToString().ToCharArray();
            var sum = 0;
            var weight = 7;

            foreach (var t in digits)
            {
                int digit = t - '0';
                sum += digit * weight--;
            }

            return sum % 10;
        }
        
        protected override object createFromString(string text)
        {
            return FromString(text);
        }
        
        public override string AsString() => Value;
        
        public int AsInt() => Number;
        
        public static Imo FromString(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new ArgumentException("Invalid IMO format: null or empty");

            if (!value.StartsWith("IMO ", StringComparison.OrdinalIgnoreCase))
                throw new ArgumentException("Invalid IMO format: must start with 'IMO '");

            var digits = value.Substring(4).Trim();
            if (digits.Length != 7 || !int.TryParse(digits, out var fullNumber))
                throw new ArgumentException("Invalid IMO format or length");

            var number = fullNumber / 10;
            var checkDigit = fullNumber % 10;

            var imo = new Imo(number);
            if (imo.CheckDigit != checkDigit)
                throw new ArgumentException("Invalid IMO check digit");

            return imo;
        }
    }
}
