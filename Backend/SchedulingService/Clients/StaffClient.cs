using System.Net.Http.Json;
using Microsoft.Extensions.Logging;
using SchedulingService.Clients.Models;
using SchedulingService.Serialization;

namespace SchedulingService.Clients;

public class StaffClient
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<StaffClient> _logger;

    public StaffClient(HttpClient httpClient, ILogger<StaffClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<IReadOnlyList<StaffMemberSummary>> GetAvailabilityForDateAsync(DateOnly date, CancellationToken ct = default)
    {
        // staff API não expõe availability específica por data ainda, mas filtramos por status ativo
        var endpoint = "api/staffmember?status=AVAILABLE";

        try
        {
            var staff = await _httpClient.GetFromJsonAsync<List<StaffMemberSummary>>(endpoint, JsonDefaults.Options, ct);
            return staff ?? new List<StaffMemberSummary>();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching staff availability");
            return Array.Empty<StaffMemberSummary>();
        }
    }
}
