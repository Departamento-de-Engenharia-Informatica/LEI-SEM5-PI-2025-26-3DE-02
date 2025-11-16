using System.Threading;
using System.Threading.Tasks;

namespace SchedulingService.Services;

public interface IServiceTokenProvider
{
    Task<string> GetTokenAsync(CancellationToken cancellationToken = default);
}
