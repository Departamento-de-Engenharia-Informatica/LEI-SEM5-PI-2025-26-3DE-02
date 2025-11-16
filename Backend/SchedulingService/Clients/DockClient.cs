using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using SchedulingService.Clients.Models;
using SchedulingService.Serialization;

namespace SchedulingService.Clients;

public class DockClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<DockClient> _logger;

    public DockClient(HttpClient httpClient, ILogger<DockClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<IReadOnlyList<DockSummary>> GetDocksAsync(CancellationToken ct = default)
    {
        try
        {
            var docks = await _httpClient.GetFromJsonAsync<List<DockSummary>>("api/dock", JsonDefaults.Options, ct);
            return docks ?? new List<DockSummary>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching docks");
            return Array.Empty<DockSummary>();
        }
    }
}
