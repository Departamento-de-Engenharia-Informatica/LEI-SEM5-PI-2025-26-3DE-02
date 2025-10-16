namespace Domain.VesselVisit;

public class CrewMember : IEquatable<CrewMember>
{
    public String Name { get; private set; }
    public CitizenID CitizenID { get; private set; }
    public String nationality { get; private set; }

    private CrewMember()
    {
        
    }

    public CrewMember(string name, CitizenID citizenID, string nationality)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Crew member name is required.", nameof(name));

        if (string.IsNullOrWhiteSpace(nationality))
            throw new ArgumentException("Crew member nationality is required.", nameof(nationality));

        Name = name;
        CitizenID = citizenID;
        this.nationality = nationality;
    }
    
    public override bool Equals(object? obj)
    {
        return Equals(obj as CrewMember);
    }
    
    public bool Equals(CrewMember? other)
    {
        return other != null && CitizenID.Equals(other.CitizenID);
    }
    
    public override int GetHashCode()
    {
        return CitizenID.GetHashCode();
    }

    public override string ToString()
    {
        return $"{Name} ({CitizenID}) - {nationality}";
    }
}