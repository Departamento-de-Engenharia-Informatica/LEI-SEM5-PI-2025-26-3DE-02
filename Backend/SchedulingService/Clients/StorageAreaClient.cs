using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using SchedulingService.Clients.Models;
using SchedulingService.Serialization;

namespace SchedulingService.Clients;

public class StorageAreaClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<StorageAreaClient> _logger;

    public StorageAreaClient(HttpClient httpClient, ILogger<StorageAreaClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<IReadOnlyList<StorageAreaSummary>> GetStorageAreasForDateAsync(DateOnly date, CancellationToken ct = default)
    {
        try
        {
            var storageAreas = await _httpClient.GetFromJsonAsync<List<StorageAreaSummary>>("api/storage-areas", JsonDefaults.Options, ct);
            return storageAreas ?? new List<StorageAreaSummary>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching storage areas");
            return Array.Empty<StorageAreaSummary>();
        }
    }
}
