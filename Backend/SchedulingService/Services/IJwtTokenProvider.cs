namespace SchedulingService.Services;

public interface IJwtTokenProvider
{
    Task<string> GetTokenAsync(CancellationToken cancellationToken = default);
}
