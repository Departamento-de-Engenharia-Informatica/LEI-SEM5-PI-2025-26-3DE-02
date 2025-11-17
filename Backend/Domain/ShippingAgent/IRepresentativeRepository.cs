namespace Domain.ShippingAgent;

using Shared;
using Domain.Auth;

public interface IRepresentativeRepository : IRepository<Representative, CitizenId>
{
    Task<bool> RepresentativeExists(CitizenId citizenId, Email email, Phone phoneNumber);
    Task<Representative?> GetByUserIdAsync(UserId userId);
}