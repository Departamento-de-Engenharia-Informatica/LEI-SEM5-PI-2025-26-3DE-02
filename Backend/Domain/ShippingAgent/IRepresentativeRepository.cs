namespace Domain.ShippingAgent;

using Shared;

public interface IRepresentativeRepository
{
    Task<List<Representative>> GetRepresentatives();
    Task<Representative?> GetRepresentativeById(int id);
    Task RegisterRepresentative(Representative representative);
    Task SaveChangesAsync();
    Task<bool> RepresentativeExists(int citizenId, Email email, Phone phoneNumber);
    Task<bool> RepresentativeExists(int id, int citizenId, Email email, Phone phoneNumber);
}