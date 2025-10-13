namespace Domain.ShippingAgent;

public class TaxNumber
{
    public string Value { get; private set; }

    public TaxNumber(string value)
    {
        Value = value;
    }
}