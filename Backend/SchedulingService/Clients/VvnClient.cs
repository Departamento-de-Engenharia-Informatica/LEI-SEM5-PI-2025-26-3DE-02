using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using SchedulingService.Clients.Models;
using SchedulingService.Serialization;

namespace SchedulingService.Clients;

public class VvnClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<VvnClient> _logger;

    public VvnClient(HttpClient httpClient, ILogger<VvnClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<IReadOnlyList<VesselVisitSummary>> GetApprovedForDateAsync(DateOnly date, CancellationToken ct = default)
    {
        var from = date.ToDateTime(TimeOnly.MinValue);
        var to = date.AddDays(1).ToDateTime(TimeOnly.MinValue);
        var query = $"api/vessel-visits?status=Approved&from={Uri.EscapeDataString(from.ToString("O"))}&to={Uri.EscapeDataString(to.ToString("O"))}";

        try
        {
            using var response = await _httpClient.GetAsync(query, ct);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Failed to fetch vessel visits: {StatusCode}", response.StatusCode);
                return Array.Empty<VesselVisitSummary>();
            }

            var payload = await response.Content.ReadFromJsonAsync<List<VesselVisitSummary>>(JsonDefaults.Options, cancellationToken: ct);
            return payload ?? new List<VesselVisitSummary>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error calling vessel visit API");
            return Array.Empty<VesselVisitSummary>();
        }
    }
}
