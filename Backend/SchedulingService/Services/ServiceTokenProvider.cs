using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SchedulingService.Options;
using SchedulingService.Services.Models;

namespace SchedulingService.Services;

public class ServiceTokenProvider : IServiceTokenProvider, IDisposable
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ServiceAccountOptions _options;
    private readonly ILogger<ServiceTokenProvider> _logger;
    private readonly SemaphoreSlim _semaphore = new(1, 1);

    private string? _cachedToken;
    private DateTimeOffset _expiresAt = DateTimeOffset.MinValue;

    public ServiceTokenProvider(
        IHttpClientFactory httpClientFactory,
        IOptions<ServiceAccountOptions> options,
        ILogger<ServiceTokenProvider> logger)
    {
        _httpClientFactory = httpClientFactory;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<string> GetTokenAsync(CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_options.TokenEndpoint))
        {
            throw new InvalidOperationException("ServiceAccount:TokenEndpoint configuration is required");
        }

        await _semaphore.WaitAsync(cancellationToken);
        try
        {
            if (!string.IsNullOrEmpty(_cachedToken) && DateTimeOffset.UtcNow < _expiresAt)
            {
                return _cachedToken;
            }

            var client = _httpClientFactory.CreateClient("ServiceTokenClient");
            var request = new ServiceTokenRequest
            {
                ClientId = _options.ClientId,
                ClientSecret = _options.ClientSecret
            };

            using var response = await client.PostAsJsonAsync(_options.TokenEndpoint, request, cancellationToken);
            response.EnsureSuccessStatusCode();

            var tokenResponse = await response.Content.ReadFromJsonAsync<ServiceTokenResponse>(cancellationToken: cancellationToken);
            if (tokenResponse is null || string.IsNullOrWhiteSpace(tokenResponse.AccessToken))
            {
                throw new InvalidOperationException("Service token endpoint returned an invalid payload");
            }

            _cachedToken = tokenResponse.AccessToken;
            var cacheSeconds = Math.Max(tokenResponse.ExpiresInSeconds - _options.ClockSkewSeconds, 5);
            _expiresAt = DateTimeOffset.UtcNow.AddSeconds(cacheSeconds);

            _logger.LogInformation("Retrieved new service token valid until {Expiry}", _expiresAt);

            return _cachedToken;
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public void Dispose()
    {
        _semaphore.Dispose();
    }
}
