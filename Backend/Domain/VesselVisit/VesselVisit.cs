using Domain.Shared;

namespace Domain.VesselVisit;

public class VesselVisit : Entity<VesselVisitId>, IAggregateRoot
{
    public string ImoNumber { get; private set; } = null!;
    public DateTimeOffset EstimatedArrival { get; private set; }
    public DateTimeOffset EstimatedDeparture { get; private set; }
    public VesselVisitStatus Status { get; private set; }
    public OperationalStatus? OperationalStatus { get; private set; }
    
    public int? AssignedDockId { get; private set; }
    public string? RejectionReason { get; private set; }
    
    private readonly List<CrewMember> _crewMembers = new();
    public IReadOnlyCollection<CrewMember> CrewMembers => _crewMembers.AsReadOnly();
    
    private readonly List<CargoManifest> _cargoManifests = new();
    public IReadOnlyCollection<CargoManifest> CargoManifests => _cargoManifests.AsReadOnly();
    
    private readonly List<VesselVisitDecision> _decisionLog = new();
    public IReadOnlyCollection<VesselVisitDecision> DecisionLog => _decisionLog.AsReadOnly();
    
    public int CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    
    private VesselVisit() { }

    public VesselVisit(string imoNumber, DateTimeOffset estimatedArrival, DateTimeOffset estimatedDeparture, int createdBy)
    {
        if (string.IsNullOrWhiteSpace(imoNumber))
            throw new ArgumentException("IMO number is required.", nameof(imoNumber));
        
        if (estimatedDeparture <= estimatedArrival)
            throw new ArgumentException("Estimated departure must be after estimated arrival.");

        ImoNumber = imoNumber;
        EstimatedArrival = estimatedArrival;
        EstimatedDeparture = estimatedDeparture;
        Status = VesselVisitStatus.InProgress;
        CreatedBy = createdBy;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
    
    public void AddCrewMember(string name, CitizenID citizenId, string nationality)
    {
        EnsureCanBeModified();
        var newMember = new CrewMember(name, citizenId, nationality);
        if (!_crewMembers.Contains(newMember))
        {
            _crewMembers.Add(newMember);
            UpdatedAt = DateTime.UtcNow;
        }
    }
    
    public void AddCrewMember(CrewMember crewMember)
    {
        EnsureCanBeModified();
        if (crewMember == null)
            throw new ArgumentNullException(nameof(crewMember));
            
        if (!_crewMembers.Contains(crewMember))
        {
            _crewMembers.Add(crewMember);
            UpdatedAt = DateTime.UtcNow;
        }
    }
    
    public void AddCrewMembers(IEnumerable<CrewMember> crewMembers)
    {
        EnsureCanBeModified();
        foreach (var crewMember in crewMembers)
        {
            if (!_crewMembers.Contains(crewMember))
            {
                _crewMembers.Add(crewMember);
            }
        }
        UpdatedAt = DateTime.UtcNow;
    }
    
    // Cargo Manifest Management
    public void AddCargoManifest(CargoManifest manifest)
    {
        EnsureCanBeModified();
        
        if (manifest == null)
            throw new ArgumentNullException(nameof(manifest));

        if (_cargoManifests.Count >= 2)
            throw new InvalidOperationException("A vessel visit can have at most 2 cargo manifests (one for loading and one for unloading).");
        
        if (_cargoManifests.Any(m => m.ManifestType == manifest.ManifestType))
            throw new InvalidOperationException($"A cargo manifest of type '{manifest.ManifestType}' already exists for this vessel visit.");

        _cargoManifests.Add(manifest);
        UpdatedAt = DateTime.UtcNow;
    }

    public void RemoveCargoManifest(ManifestType manifestType)
    {
        EnsureCanBeModified();
        
        var manifest = _cargoManifests.FirstOrDefault(m => m.ManifestType == manifestType);
        if (manifest != null)
        {
            _cargoManifests.Remove(manifest);
            UpdatedAt = DateTime.UtcNow;
        }
    }
    
    public void UpdateEstimatedTimes(DateTimeOffset newEstimatedArrival, DateTimeOffset newEstimatedDeparture)
    {
        EnsureCanBeModified();
        
        if (newEstimatedDeparture <= newEstimatedArrival)
            throw new ArgumentException("Estimated departure must be after estimated arrival.");

        EstimatedArrival = newEstimatedArrival;
        EstimatedDeparture = newEstimatedDeparture;
        UpdatedAt = DateTime.UtcNow;
    }
    
    public void Submit()
    {
        if (Status != VesselVisitStatus.InProgress)
            throw new InvalidOperationException("Only vessel visits in progress can be submitted.");
        
        if (RequiresCrewInfo() && _crewMembers.Count == 0)
            throw new InvalidOperationException("Crew information is required when handling hazardous cargo.");

        Status = VesselVisitStatus.Submitted;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Approve(int officerId, int dockId)
    {
        if (Status != VesselVisitStatus.Submitted)
            throw new InvalidOperationException("Only submitted vessel visits can be approved.");

        if (officerId <= 0)
            throw new ArgumentException("Officer ID must be valid.", nameof(officerId));

        if (dockId <= 0)
            throw new ArgumentException("Dock ID must be valid.", nameof(dockId));

        Status = VesselVisitStatus.Approved;
        AssignedDockId = dockId;
        OperationalStatus = Domain.VesselVisit.OperationalStatus.Waiting; // Initialize to Waiting when approved
        UpdatedAt = DateTime.UtcNow;

        // Log the decision
        var decision = new VesselVisitDecision(
            Id,
            DecisionType.Approved,
            officerId,
            dockId,
            null);
        _decisionLog.Add(decision);
    }

    public void Reject(int officerId, string rejectionReason)
    {
        if (Status != VesselVisitStatus.Submitted)
            throw new InvalidOperationException("Only submitted vessel visits can be rejected.");

        if (officerId <= 0)
            throw new ArgumentException("Officer ID must be valid.", nameof(officerId));

        if (string.IsNullOrWhiteSpace(rejectionReason))
            throw new ArgumentException("Rejection reason is required.", nameof(rejectionReason));

        if (rejectionReason.Length < 10)
            throw new ArgumentException("Rejection reason must be at least 10 characters.", nameof(rejectionReason));

        Status = VesselVisitStatus.Rejected;
        RejectionReason = rejectionReason;
        UpdatedAt = DateTime.UtcNow;

        // Log the decision
        var decision = new VesselVisitDecision(
            Id,
            DecisionType.Rejected,
            officerId,
            null,
            rejectionReason);
        _decisionLog.Add(decision);
    }

    /// <summary>
    /// Reassigns the vessel visit to a different dock as part of dock rebalancing (US 4.3.3)
    /// </summary>
    public void ReassignDock(int officerId, int newDockId, string reason)
    {
        if (Status != VesselVisitStatus.Approved)
            throw new InvalidOperationException("Only approved vessel visits can be reassigned during rebalancing.");

        if (officerId <= 0)
            throw new ArgumentException("Officer ID must be valid.", nameof(officerId));

        if (newDockId <= 0)
            throw new ArgumentException("New dock ID must be valid.", nameof(newDockId));

        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("Reason for reassignment is required.", nameof(reason));

        if (newDockId == AssignedDockId)
            throw new InvalidOperationException("New dock must be different from current dock.");

        var previousDockId = AssignedDockId;
        AssignedDockId = newDockId;
        UpdatedAt = DateTime.UtcNow;

        // Log the reassignment as a decision
        var decision = new VesselVisitDecision(
            Id,
            DecisionType.Approved,  // Still approved, just reassigned
            officerId,
            newDockId,
            $"Dock rebalanced from {previousDockId} to {newDockId}. Reason: {reason}");
        _decisionLog.Add(decision);
    }
    
    public void ChangeStatus(VesselVisitStatus newStatus)
    {
        switch (Status)
        {
            case VesselVisitStatus.InProgress:
                if (newStatus == VesselVisitStatus.Approved)
                    throw new InvalidOperationException("Cannot approve without submission.");
                if (newStatus == VesselVisitStatus.Rejected)
                    throw new InvalidOperationException("Cannot reject without submission.");
                break;
                
            case VesselVisitStatus.Submitted:
                if (newStatus == VesselVisitStatus.InProgress)
                    throw new InvalidOperationException("Cannot change status back to in progress after submission.");
                break;
                
            case VesselVisitStatus.Approved:
            case VesselVisitStatus.Rejected:
                throw new InvalidOperationException($"Cannot change status after {Status}.");
        }

        Status = newStatus;
        UpdatedAt = DateTime.UtcNow;
    }
    
    /// <summary>
    /// Updates the operational status of the vessel (for logistics tracking)
    /// </summary>
    public void UpdateOperationalStatus(OperationalStatus newOperationalStatus)
    {
        // Only approved vessels can have operational status updates
        if (Status != VesselVisitStatus.Approved)
            throw new InvalidOperationException("Only approved vessel visits can have operational status updates.");

        this.OperationalStatus = newOperationalStatus;
        UpdatedAt = DateTime.UtcNow;
    }
    
    public bool RequiresCrewInfo()
    {
        return _cargoManifests.Any(m => m.HasHazardousCargo());
    }

    public bool HasCargoManifest(ManifestType manifestType)
    {
        return _cargoManifests.Any(m => m.ManifestType == manifestType);
    }

    public int GetTotalContainerCount()
    {
        return _cargoManifests.Sum(m => m.GetContainerCount());
    }

    private void EnsureCanBeModified()
    {
        if (Status != VesselVisitStatus.InProgress)
            throw new InvalidOperationException($"Cannot modify a vessel visit with status '{Status}'. Only vessel visits 'InProgress' can be modified.");
    }
}