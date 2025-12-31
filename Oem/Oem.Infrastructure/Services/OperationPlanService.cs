using System.Linq;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Oem.Application.Contracts.Dtos;
using Oem.Application.Contracts.Requests;
using Oem.Application.Contracts.Services;
using Oem.Domain.Entities;
using Oem.Infrastructure.Persistence;
using Oem.Infrastructure.Options;

namespace Oem.Infrastructure.Services;

public class OperationPlanService : IOperationPlanService
{
    private readonly OemDbContext _dbContext;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly SchedulingOptions _schedulingOptions;

    public OperationPlanService(
        OemDbContext dbContext,
        IHttpClientFactory httpClientFactory,
        IOptions<SchedulingOptions> schedulingOptions)
    {
        _dbContext = dbContext;
        _httpClientFactory = httpClientFactory;
        _schedulingOptions = schedulingOptions.Value;
    }

    public Task<IReadOnlyCollection<OperationPlanDto>> GenerateAsync(GenerateOperationPlansRequest request, CancellationToken cancellationToken = default)
    {
        return GenerateInternalAsync(request, cancellationToken);
    }

    public async Task<OperationPlanDto> CreateAsync(CreateOperationPlanRequest request, CancellationToken cancellationToken = default)
    {
        // Resolve VVN per task up-front (VesselId string -> canonical VVN GUID)
        var taskInputs = new List<(CreateOperationTaskRequest Req, Guid VvnId)>();
        foreach (var taskReq in request.Tasks)
        {
            var resolvedTaskVvn = await ResolveTaskVvnAsync(taskReq, cancellationToken);
            taskInputs.Add((taskReq, resolvedTaskVvn));
        }

        // Try to find an existing draft plan for the same day/algorithm to avoid one-plan-per-task
        var primaryVvn = Guid.Empty; // plan-level VVN no longer used; keep empty
        var existingPlan = await _dbContext.OperationPlans
            .Include(p => p.Tasks)
            .ThenInclude(t => t.Resources)
            .FirstOrDefaultAsync(p => p.TargetDate == request.TargetDate
                                       && p.Algorithm.ToLower() == request.Algorithm.ToLower()
                                       && p.CreatedByUserId == request.CreatedByUserId
                                       && p.Status == OperationPlanStatus.Draft,
                cancellationToken);

        var plan = existingPlan ?? new OperationPlan(
            primaryVvn,
            request.TargetDate,
            request.Algorithm,
            request.CreatedByUserId,
            request.CreatedByName,
            null)
        {
            Notes = request.Notes
        };

        // Build tasks using a sequence offset if the plan already has tasks
        var sequenceOffset = plan.Tasks.Any() ? plan.Tasks.Max(t => t.SequenceNo) : 0;
        var newTasks = new List<OperationTask>();

        foreach (var (taskReq, vvnId, idx) in taskInputs.Select((t, i) => (t.Req, t.VvnId, i)))
        {
            var resources = new List<AssignedResource>();
            foreach (var r in taskReq.Resources)
            {
                var resourceGuid = await ResolveResourceGuidAsync(r.ResourceId, r.ResourceType, r.Metadata, cancellationToken);
                var assigned = new AssignedResource(Guid.Empty, resourceGuid, r.ResourceType, r.StartWindow, r.EndWindow, r.Metadata);
                resources.Add(assigned);
            }

            var sequenceNo = sequenceOffset + idx + 1;
            var task = new OperationTask(plan.Id, vvnId, taskReq.VesselId, sequenceNo, taskReq.OperationType, taskReq.Location, taskReq.StartWindow, taskReq.EndWindow, taskReq.Remarks, resources);

            foreach (var resource in task.Resources)
            {
                resource.OperationTaskId = task.Id;
            }

            newTasks.Add(task);
        }

        plan.Tasks.AddRange(newTasks);

        if (existingPlan is null)
        {
            await _dbContext.OperationPlans.AddAsync(plan, cancellationToken);
        }
        else
        {
            await _dbContext.OperationTasks.AddRangeAsync(newTasks, cancellationToken);
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Map(plan);
    }

    public async Task<OperationPlanDto?> GetAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var plan = await _dbContext.OperationPlans
            .Include(p => p.Tasks)
            .ThenInclude(t => t.Resources)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

        return plan is null ? null : Map(plan);
    }

    public async Task<IReadOnlyCollection<OperationPlanDto>> QueryAsync(OperationPlanQuery query, CancellationToken cancellationToken = default)
    {
        var plans = _dbContext.OperationPlans
            .Include(p => p.Tasks)
            .ThenInclude(t => t.Resources)
            .AsQueryable();

        if (query.TargetDate is not null)
        {
            plans = plans.Where(p => p.TargetDate == query.TargetDate);
        }

        if (query.VvnId is not null)
        {
            plans = plans.Where(p => p.VvnId == query.VvnId);
        }

        if (!string.IsNullOrWhiteSpace(query.Status) && Enum.TryParse<OperationPlanStatus>(query.Status, true, out var status))
        {
            plans = plans.Where(p => p.Status == status);
        }

        var results = await plans.ToListAsync(cancellationToken);
        return results.Select(Map).ToArray();
    }

    public async Task<OperationPlanDto?> UpdateAsync(Guid id, UpdateOperationPlanRequest request, CancellationToken cancellationToken = default)
    {
        var plan = await _dbContext.OperationPlans
            .Include(p => p.Tasks)
            .ThenInclude(t => t.Resources)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

        if (plan is null)
        {
            return null;
        }

        plan.Notes = request.Notes;
        if (Enum.TryParse<OperationPlanStatus>(request.Status, true, out var status))
        {
            plan.Status = status;
        }

        // Replace tasks if provided
        if (request.Tasks.Any())
        {
            _dbContext.OperationTasks.RemoveRange(plan.Tasks);
            var newTasks = request.Tasks.Select(MapToEntity).ToList();
            foreach (var task in newTasks)
            {
                task.OperationPlanId = plan.Id;
                foreach (var resource in task.Resources)
                {
                    resource.OperationTaskId = task.Id;
                }
            }

            plan.Tasks = newTasks;
            await _dbContext.OperationTasks.AddRangeAsync(newTasks, cancellationToken);
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Map(plan);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var plan = await _dbContext.OperationPlans.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (plan is null)
        {
            return false;
        }

        _dbContext.OperationPlans.Remove(plan);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static OperationPlanDto Map(OperationPlan plan)
    {
        return new OperationPlanDto
        {
            Id = plan.Id,
            VvnId = plan.VvnId,
            TargetDate = plan.TargetDate,
            Algorithm = plan.Algorithm,
            Status = plan.Status.ToString(),
            CreatedAt = plan.CreatedAt,
            CreatedByUserId = plan.CreatedByUserId,
            CreatedByName = plan.CreatedByName,
            Notes = plan.Notes,
            Tasks = plan.Tasks.Select(Map).ToArray()
        };
    }

    private static OperationTaskDto Map(OperationTask task)
    {
        return new OperationTaskDto
        {
            Id = task.Id,
            OperationPlanId = task.OperationPlanId,
            VvnId = task.VvnId,
            VesselExternalId = task.VesselExternalId,
            SequenceNo = task.SequenceNo,
            OperationType = task.OperationType,
            Location = task.Location,
            StartWindow = task.StartWindow,
            EndWindow = task.EndWindow,
            Remarks = task.Remarks,
            Resources = task.Resources.Select(Map).ToArray()
        };
    }

    private static AssignedResourceDto Map(AssignedResource resource)
    {
        return new AssignedResourceDto
        {
            Id = resource.Id,
            OperationTaskId = resource.OperationTaskId,
            ResourceId = resource.ResourceId,
            ResourceType = resource.ResourceType,
            StartWindow = resource.StartWindow,
            EndWindow = resource.EndWindow,
            Metadata = resource.Metadata
        };
    }

    private static OperationTask MapToEntity(OperationTaskDto dto)
    {
        var resources = dto.Resources.Select(MapToEntity).ToList();
        var task = new OperationTask(
            dto.OperationPlanId,
            dto.VvnId,
            dto.VesselExternalId,
            dto.SequenceNo,
            dto.OperationType,
            dto.Location,
            dto.StartWindow,
            dto.EndWindow,
            dto.Remarks,
            resources);

        foreach (var resource in resources)
        {
            resource.OperationTaskId = task.Id;
        }

        return task;
    }

    private static AssignedResource MapToEntity(AssignedResourceDto dto)
    {
        return new AssignedResource
        {
            OperationTaskId = dto.OperationTaskId,
            ResourceId = dto.ResourceId,
            ResourceType = dto.ResourceType,
            StartWindow = dto.StartWindow,
            EndWindow = dto.EndWindow,
            Metadata = dto.Metadata
        };
    }

    private async Task<IReadOnlyCollection<OperationPlanDto>> GenerateInternalAsync(GenerateOperationPlansRequest request, CancellationToken cancellationToken)
    {
        // Choose scheduling endpoint based on requested algorithm
        var algorithm = string.IsNullOrWhiteSpace(request.Algorithm) ? "auto" : request.Algorithm.Trim().ToLowerInvariant();
        var path = algorithm switch
        {
            "heuristic" => "/schedule/heuristic",
            "optimal" => "/schedule/optimal",
            "genetic" => "/schedule/genetic",
            "auto" or _ => "/schedule/auto"
        };

        var baseUrl = string.IsNullOrWhiteSpace(_schedulingOptions.BaseUrl)
            ? "http://localhost:5182"
            : _schedulingOptions.BaseUrl.TrimEnd('/');

        var client = _httpClientFactory.CreateClient("Scheduling");
        client.BaseAddress ??= new Uri(baseUrl);

        var payload = new { date = request.TargetDate.ToString("yyyy-MM-dd") };
        using var response = await client.PostAsJsonAsync(path, payload, cancellationToken);
        response.EnsureSuccessStatusCode();

        var schedule = await response.Content.ReadFromJsonAsync<ScheduleResponse>(cancellationToken: cancellationToken)
            ?? new ScheduleResponse("error", "Empty response", new List<ScheduledOperation>(), false, new List<string>(), null, null);

        var selectedAlgorithm = schedule.SelectedAlgorithm ?? algorithm;

        // Group operations by normalized vessel id (trimmed, case-insensitive) and map into operation plans
        var plans = new List<OperationPlanDto>();
        var normalizedGroups = schedule.Result
            .GroupBy(o => (o.VesselId ?? string.Empty).Trim().ToUpperInvariant())
            .ToList();

        foreach (var group in normalizedGroups)
        {
            // Use the first original vessel id from the group as canonical external id
            var originalVesselId = group.First().VesselId ?? string.Empty;
            var planId = Guid.NewGuid();
            var vvnId = await ResolveVvnIdAsync(originalVesselId, cancellationToken);

            var tasks = group
                .Select((op, idx) => MapScheduledOperationToTask(planId, vvnId, op, idx + 1))
                .ToArray();

            var planDto = new OperationPlanDto
            {
                Id = planId,
                VvnId = vvnId,
                TargetDate = request.TargetDate,
                Algorithm = selectedAlgorithm,
                Status = OperationPlanStatus.Draft.ToString(),
                CreatedAt = DateTimeOffset.UtcNow,
                CreatedByUserId = request.RequestedByUserId,
                CreatedByName = request.RequestedByName,
                Notes = schedule.SelectionReason ?? schedule.Message,
                Tasks = tasks
            };

            plans.Add(planDto);

            if (!request.PreviewOnly)
            {
                var createRequest = new CreateOperationPlanRequest
                {
                    VvnId = Guid.Empty,
                    TargetDate = planDto.TargetDate,
                    Algorithm = planDto.Algorithm,
                    Notes = planDto.Notes,
                    CreatedByUserId = request.RequestedByUserId,
                    CreatedByName = request.RequestedByName,
                    Tasks = tasks.Select(MapToCreateTaskRequest).ToArray()
                };

                // Persist using existing create pipeline to reuse mappings and validations
                await CreateAsync(createRequest, cancellationToken);
            }
        }

        return plans;
    }

    private static OperationTaskDto MapScheduledOperationToTask(Guid planId, Guid vvnId, ScheduledOperation op, int sequenceNo)
    {
        var taskId = Guid.NewGuid();
        var resources = new List<AssignedResourceDto>();

        void AddResource(string? resourceId, string resourceType)
        {
            if (string.IsNullOrWhiteSpace(resourceId)) return;
            // For preview, keep the external string so we can resolve later when persisting
            var guid = Guid.TryParse(resourceId, out var parsed) ? parsed : Guid.Empty;
            resources.Add(new AssignedResourceDto
            {
                Id = Guid.NewGuid(),
                OperationTaskId = taskId,
                ResourceId = guid,
                ResourceType = resourceType,
                StartWindow = op.Start,
                EndWindow = op.End,
                Metadata = resourceId // stash external id for resolution during persist
            });
        }

        AddResource(op.Crane, "Crane");
        foreach (var staff in op.Staff)
        {
            AddResource(staff, "Staff");
        }
        AddResource(op.StorageArea, "StorageArea");
        AddResource(op.Dock, "Dock");

        var remarks = string.IsNullOrWhiteSpace(op.Warning) ? string.Empty : $"Warning: {op.Warning}";

        return new OperationTaskDto
        {
            Id = taskId,
            OperationPlanId = planId,
            VvnId = vvnId,
            VesselExternalId = op.VesselId ?? string.Empty,
            SequenceNo = sequenceNo,
            OperationType = "Loading/Unloading",
            Location = op.Dock,
            StartWindow = op.Start,
            EndWindow = op.End,
            Remarks = remarks,
            Resources = resources
        };
    }

    private static CreateOperationTaskRequest MapToCreateTaskRequest(OperationTaskDto dto)
    {
        return new CreateOperationTaskRequest
        {
            VvnId = dto.VvnId.ToString(),
            VesselId = dto.VesselExternalId,
            SequenceNo = dto.SequenceNo,
            OperationType = dto.OperationType,
            Location = dto.Location,
            StartWindow = dto.StartWindow,
            EndWindow = dto.EndWindow,
            Remarks = dto.Remarks,
            Resources = dto.Resources.Select(r => new CreateAssignedResourceRequest
            {
                ResourceId = string.IsNullOrWhiteSpace(r.Metadata) ? r.ResourceId.ToString() : r.Metadata,
                ResourceType = r.ResourceType,
                StartWindow = r.StartWindow,
                EndWindow = r.EndWindow,
                Metadata = r.Metadata
            }).ToArray()
        };
    }

    private async Task<Guid> ResolveTaskVvnAsync(CreateOperationTaskRequest taskReq, CancellationToken cancellationToken)
    {
        // Prefer explicit VVN string if provided; otherwise resolve from external vessel id
        if (!string.IsNullOrWhiteSpace(taskReq.VvnId) && Guid.TryParse(taskReq.VvnId, out var parsedVvn))
        {
            return await ResolveVvnIdAsync(parsedVvn, cancellationToken);
        }

        var externalId = string.IsNullOrWhiteSpace(taskReq.VesselId) ? taskReq.VvnId : taskReq.VesselId;
        return await ResolveVvnIdAsync(externalId ?? string.Empty, cancellationToken);
    }

    private async Task<Guid> ResolveResourceGuidAsync(string externalId, string resourceType, string metadata, CancellationToken cancellationToken)
    {
        var existing = await _dbContext.Resources.FirstOrDefaultAsync(r => r.ExternalId == externalId && r.ResourceType == resourceType, cancellationToken);
        if (existing is not null)
        {
            return existing.Id;
        }

        var resource = new Resource
        {
            ExternalId = externalId,
            ResourceType = resourceType,
            Metadata = metadata
        };

        _dbContext.Resources.Add(resource);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return resource.Id;
    }

    private async Task<Guid> ResolveVvnIdAsync(Guid vvnId, CancellationToken cancellationToken)
    {
        // Persist mapping if not yet present
        var existing = await _dbContext.VvnMappings.FirstOrDefaultAsync(v => v.VvnId == vvnId, cancellationToken);
        if (existing is null)
        {
            _dbContext.VvnMappings.Add(new VvnMapping { ExternalVesselId = vvnId.ToString(), VvnId = vvnId });
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        return vvnId;
    }

    private async Task<Guid> ResolveVvnIdAsync(string externalVesselId, CancellationToken cancellationToken)
    {
        // If caller already provided a GUID, trust it and optionally persist mapping
        if (Guid.TryParse(externalVesselId, out var parsed))
        {
            var existing = await _dbContext.VvnMappings.FirstOrDefaultAsync(v => v.ExternalVesselId == externalVesselId, cancellationToken);
            if (existing is null)
            {
                _dbContext.VvnMappings.Add(new VvnMapping { ExternalVesselId = externalVesselId, VvnId = parsed });
                await _dbContext.SaveChangesAsync(cancellationToken);
            }
            return parsed;
        }

        var mapping = await _dbContext.VvnMappings.FirstOrDefaultAsync(v => v.ExternalVesselId == externalVesselId, cancellationToken);
        if (mapping is not null)
        {
            return mapping.VvnId;
        }

        var generated = Guid.NewGuid();
        _dbContext.VvnMappings.Add(new VvnMapping { ExternalVesselId = externalVesselId, VvnId = generated });
        await _dbContext.SaveChangesAsync(cancellationToken);
        return generated;
    }

    private record ScheduleResponse(
        string Status,
        string Message,
        List<ScheduledOperation> Result,
        bool? MockData,
        List<string>? MockSources,
        string? SelectedAlgorithm,
        string? SelectionReason);

    private record ScheduledOperation(
        string VesselId,
        DateTimeOffset Start,
        DateTimeOffset End,
        string Dock,
        string Crane,
        List<string> Staff,
        string StorageArea,
        string? Warning);
}
