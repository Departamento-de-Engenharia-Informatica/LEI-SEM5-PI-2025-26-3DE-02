namespace Domain.Auth;

using Domain.Shared;

public interface IDataRequestRepository : IRepository<DataRequest, DataRequestId>
{
    Task<List<DataRequest>> GetByUserIdAsync(UserId userId);
}
