namespace Domain.Vessel;

using System.ComponentModel.DataAnnotations;

public class Imo
{
    public string Value => $"IMO {Number}{CheckDigit}";

    [Range(100000, 999999, ErrorMessage = "Number must have exactly 6 digits")]
    public int Number { get; private set; }

    public int CheckDigit { get; private set; }
    
    private Imo() { }
    public Imo(int number)
    {
        if (number < 100000 || number > 999999)
            throw new ArgumentException("IMO number must have exactly 6 digits", nameof(number));
        
        var sum = 0;
        for (var i = 0; i < 6; i++)
        {
            var digit = number % (i + 2);
            sum += digit;
        }

        Number = number;
        CheckDigit = sum % 10;
    }
    
    public static Imo FromString(string value)
    {
        if (!value.StartsWith("IMO "))
            throw new ArgumentException("Invalid IMO format");

        var digits = value.Substring(4);
        if (digits.Length != 7)
            throw new ArgumentException("Invalid IMO length");

        var number = int.Parse(digits.Substring(0, 6));
        var checkDigit = int.Parse(digits.Substring(6, 1));

        return new Imo(number) { CheckDigit = checkDigit };
    }
    
    public override string ToString() => Value;
}