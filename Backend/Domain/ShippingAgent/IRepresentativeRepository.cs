namespace Domain.ShippingAgent;

using Shared;

public interface IRepresentativeRepository : IRepository<Representative, CitizenId>
{
    Task<bool> RepresentativeExists(CitizenId citizenId, Email email, Phone phoneNumber);
}