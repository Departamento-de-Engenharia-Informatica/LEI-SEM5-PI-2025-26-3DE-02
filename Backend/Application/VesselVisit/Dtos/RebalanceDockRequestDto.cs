namespace Application.VesselVisit.Dtos;

public record RebalanceDockRequestDto
{
    public string Date { get; init; } = null!;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Date))
            throw new ArgumentException("Date is required.");
        
        if (!DateTime.TryParse(Date, out _))
            throw new ArgumentException("Date must be in valid format (YYYY-MM-DD).");
    }
}


