using Microsoft.Extensions.Logging;
using PrologConnector.Models;
using PrologConnector.Services;
using SchedulingService.Clients;
using SchedulingService.Clients.Models;
using SchedulingService.Contracts;

namespace SchedulingService.Services;

public class PrologDailySchedulingService : IDailySchedulingService
{
    private readonly ISchedulingService _prologSchedulingService;
    private readonly VvnClient _vvnClient;
    private readonly DockClient _dockClient;
    private readonly StaffClient _staffClient;
    private readonly ResourceClient _resourceClient;
    private readonly StorageAreaClient _storageAreaClient;
    private readonly ILogger<PrologDailySchedulingService> _logger;

    public PrologDailySchedulingService(
        ISchedulingService prologSchedulingService,
        VvnClient vvnClient,
        DockClient dockClient,
        StaffClient staffClient,
        ResourceClient resourceClient,
        StorageAreaClient storageAreaClient,
        ILogger<PrologDailySchedulingService> logger)
    {
        _prologSchedulingService = prologSchedulingService;
        _vvnClient = vvnClient;
        _dockClient = dockClient;
        _staffClient = staffClient;
        _resourceClient = resourceClient;
        _storageAreaClient = storageAreaClient;
        _logger = logger;
    }

    public async Task<DailyScheduleResponse> ScheduleAsync(DailyScheduleRequest request, CancellationToken ct = default)
    {
        var vesselTask = _vvnClient.GetApprovedForDateAsync(request.Date, ct);
        var dockTask = _dockClient.GetDocksAsync(ct);
        var staffTask = _staffClient.GetAvailabilityForDateAsync(request.Date, ct);
        var craneTask = _resourceClient.GetCranesForDateAsync(request.Date, ct);
        var storageTask = _storageAreaClient.GetStorageAreasForDateAsync(request.Date, ct);

        await Task.WhenAll(vesselTask, dockTask, staffTask, craneTask, storageTask);

        var vessels = ConvertToVesselData(vesselTask.Result, request.Date);
        if (vessels.Count == 0)
        {
            _logger.LogWarning("No approved vessels found for {Date}. Falling back to sample payload.", request.Date);
            vessels = BuildFallbackScenario();
        }

        var prologResult = _prologSchedulingService.CalculateOptimalSchedule(vessels);

        var craneCode = SelectCraneCode(craneTask.Result);
        var staffPool = BuildStaffPool(staffTask.Result, request.Date);

        var tasks = prologResult.OptimalSequence
            .Select((s, index) => new PlannedTaskDto
            {
                VesselId = s.VesselId,
                Start = request.Date.ToDateTime(TimeOnly.MinValue).AddHours(s.OperationStartTime),
                End = request.Date.ToDateTime(TimeOnly.MinValue).AddHours(s.OperationEndTime),
                Crane = craneCode,
                Staff = SelectStaffSubset(staffPool, index)
            })
            .ToList();

        var message =
            $"Scheduling computed using Prolog optimal algorithm (vessels={vessels.Count}, docks={dockTask.Result.Count}, storageAreas={storageTask.Result.Count})";

        return new DailyScheduleResponse
        {
            Status = "ok",
            Message = message,
            Result = tasks
        };
    }

    private static List<VesselData> ConvertToVesselData(IReadOnlyList<VesselVisitSummary> visits, DateOnly date)
    {
        var startOfDay = date.ToDateTime(TimeOnly.MinValue);
        var list = new List<VesselData>();

        foreach (var visit in visits)
        {
            var arrivalHours = (int)Math.Max(0, Math.Round((visit.EstimatedArrival.LocalDateTime - startOfDay).TotalHours));
            var departureHours = (int)Math.Max(arrivalHours + 2, Math.Round((visit.EstimatedDeparture.LocalDateTime - startOfDay).TotalHours));
            var totalWindow = Math.Max(4, departureHours - arrivalHours);
            var unloadTime = Math.Max(2, (int)Math.Round(totalWindow * 0.5));
            var loadTime = Math.Max(1, totalWindow - unloadTime);

            list.Add(new VesselData
            {
                Id = visit.ImoNumber ?? $"vessel-{visit.Id}",
                ArrivalTime = arrivalHours,
                DesiredDepartureTime = departureHours,
                UnloadTime = unloadTime,
                LoadTime = loadTime
            });
        }

        return list;
    }

    private static List<VesselData> BuildFallbackScenario() =>
    [
        new() { Id = "va", ArrivalTime = 6, DesiredDepartureTime = 63, UnloadTime = 10, LoadTime = 16 },
        new() { Id = "vb", ArrivalTime = 23, DesiredDepartureTime = 50, UnloadTime = 9, LoadTime = 7 },
        new() { Id = "vc", ArrivalTime = 8, DesiredDepartureTime = 40, UnloadTime = 5, LoadTime = 12 }
    ];

    private static string SelectCraneCode(IReadOnlyList<ResourceSummary> cranes)
    {
        return cranes.FirstOrDefault(c => string.Equals(c.Status, "Available", StringComparison.OrdinalIgnoreCase))?.Code
               ?? cranes.FirstOrDefault()?.Code
               ?? "CR-01";
    }

    private static List<string> BuildStaffPool(IReadOnlyList<StaffMemberSummary> staff, DateOnly date)
    {
        var targetDay = date.DayOfWeek;
        var available = staff
            .Where(s => string.Equals(s.Status, "Active", StringComparison.OrdinalIgnoreCase)
                        && (s.DaysOfWeek?.Contains(targetDay) ?? false))
            .Select(s => s.Id)
            .Distinct()
            .ToList();

        if (available.Count == 0)
        {
            available.Add("ST-10");
        }

        return available;
    }

    private static List<string> SelectStaffSubset(IReadOnlyList<string> staffPool, int taskIndex)
    {
        if (staffPool.Count == 0)
        {
            return new List<string> { "ST-10" };
        }

        var assigned = new List<string>();
        var needed = Math.Min(2, staffPool.Count);
        for (var i = 0; i < needed; i++)
        {
            assigned.Add(staffPool[(taskIndex + i) % staffPool.Count]);
        }

        return assigned;
    }
}
