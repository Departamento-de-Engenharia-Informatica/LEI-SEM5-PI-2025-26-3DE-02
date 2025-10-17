namespace Domain.VesselVisit;

public record CrewMember
{
    public string Name { get; }
    public CitizenID CitizenId { get; }
    public string Nationality { get; }

    public CrewMember(string name, CitizenID citizenID, string nationality)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Crew member name is required.", nameof(name));

        if (string.IsNullOrWhiteSpace(nationality))
            throw new ArgumentException("Crew member nationality is required.", nameof(nationality));

        Name = name;
        CitizenId = citizenID ?? throw new ArgumentNullException(nameof(citizenID));
        Nationality = nationality;
    }

    public override string ToString()
    {
        return $"{Name} ({CitizenId}) - {Nationality}";
    }
}