namespace Domain.Vessel;

using Shared;

public class VesselMeasurements : IValueObject
{
    public double Length { get; }
    public double Beam { get; }
    public double Draft { get; }

    protected VesselMeasurements()
    {
    }

    public VesselMeasurements(
        double length,
        double beam,
        double draft)
    {
        if (length <= 0)
            throw new ArgumentException("Length must be positive.", nameof(length));
        if (beam <= 0)
            throw new ArgumentException("Beam must be positive.", nameof(beam));
        if (draft <= 0)
            throw new ArgumentException("Draft must be positive.", nameof(draft));

        if (beam >= length)
            throw new ArgumentException("Beam cannot be greater than length.", nameof(beam));
        if (draft >= beam / 2)
            throw new ArgumentException("Draft is unrealistically large compared to beam.", nameof(draft));

        Length = length;
        Beam = beam;
        Draft = draft;
    }
}