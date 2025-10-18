using Domain.Shared;

namespace Domain.VesselVisit;

public class CrewMember : IValueObject
{
    public string Name { get; private set; }
    public CitizenID CitizenId { get; private set; }
    public string Nationality { get; private set; }

    private CrewMember() { }
    
    public CrewMember(string name, CitizenID citizenId, string nationality)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Crew member name is required.", nameof(name));

        if (string.IsNullOrWhiteSpace(nationality))
            throw new ArgumentException("Crew member nationality is required.", nameof(nationality));

        Name = name;
        CitizenId = citizenId ?? throw new ArgumentNullException(nameof(citizenId));
        Nationality = nationality;
    }

    public override string ToString()
    {
        return $"{Name} ({CitizenId}) - {Nationality}";
    }
    
    public override bool Equals(object? obj)
    {
        if (obj is CrewMember other)
            return Name == other.Name && 
                   CitizenId.Equals(other.CitizenId) && 
                   Nationality == other.Nationality;
        return false;
    }
    
    public override int GetHashCode()
    {
        return HashCode.Combine(Name, CitizenId, Nationality);
    }
}