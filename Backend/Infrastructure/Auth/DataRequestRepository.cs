namespace Infrastructure.Auth;

using Domain.Auth;
using Microsoft.EntityFrameworkCore;

public class DataRequestRepository : BaseRepository<DataRequest, DataRequestId>, IDataRequestRepository
{
    public DataRequestRepository(ApplicationDbContext context) : base(context.DataRequests)
    {
    }

    public async Task<List<DataRequest>> GetByUserIdAsync(UserId userId)
    {
        return await Query()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.RequestedAt)
            .ToListAsync();
    }
}
