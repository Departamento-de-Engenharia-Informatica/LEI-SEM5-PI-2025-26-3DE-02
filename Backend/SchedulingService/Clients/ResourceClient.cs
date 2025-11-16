using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using SchedulingService.Clients.Models;
using SchedulingService.Serialization;

namespace SchedulingService.Clients;

public class ResourceClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<ResourceClient> _logger;

    public ResourceClient(HttpClient httpClient, ILogger<ResourceClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<IReadOnlyList<ResourceSummary>> GetCranesForDateAsync(DateOnly date, CancellationToken ct = default)
    {
        try
        {
            var resources = await _httpClient.GetFromJsonAsync<List<ResourceSummary>>("api/resources", JsonDefaults.Options, ct);
            var cranes = resources?
                .Where(r => r.Kind.Contains("Crane", StringComparison.OrdinalIgnoreCase))
                .ToList();
            return cranes ?? new List<ResourceSummary>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching cranes");
            return Array.Empty<ResourceSummary>();
        }
    }
}
