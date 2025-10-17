namespace Domain.ShippingAgent;

using System;
using Shared;

public class CitizenId : EntityId
{
    public CitizenId(int value) : base(value)
    {
        if (!IsValidNif(value))
            throw new ArgumentException($"Invalid Portuguese Citizen ID (NIF): {value}");
    }

    protected override object createFromString(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Citizen ID cannot be empty.", nameof(text));

        if (!int.TryParse(text.Trim(), out int nif))
            throw new ArgumentException("Citizen ID must be a valid number.", nameof(text));

        if (!IsValidNif(nif))
            throw new ArgumentException("Invalid Portuguese Citizen ID (NIF).", nameof(text));

        return nif;
    }

    public override string AsString()
    {
        return ObjValue.ToString()!;
    }
    
    public int AsInt()
    {
        return (int)ObjValue;
    }

    private static bool IsValidNif(int nif)
    {
        string nifStr = nif.ToString();
        
        if (nifStr.Length != 9)
            return false;

        int firstDigit = int.Parse(nifStr[0].ToString());
        if (!(firstDigit is 1 or 2 or 3 or 5 or 6 or 8 or 9))
            return false;
        
        int total = 0;
        for (int i = 0; i < 8; i++)
            total += (nifStr[i] - '0') * (9 - i);

        int checkDigit = 11 - (total % 11);
        if (checkDigit >= 10)
            checkDigit = 0;

        return checkDigit == (nifStr[8] - '0');
    }
}