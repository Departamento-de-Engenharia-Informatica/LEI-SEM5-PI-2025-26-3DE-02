using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class VesselVisitTests
{
    #region Constructor Tests

    [Fact]
    public void Constructor_WithValidData_ShouldCreateVesselVisit()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(1);
        var estimatedDeparture = DateTimeOffset.UtcNow.AddDays(2);
        var createdBy = 123456;

        // Act
        var vesselVisit = new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy);

        // Assert
        Assert.Equal(imoNumber, vesselVisit.ImoNumber);
        Assert.Equal(estimatedArrival, vesselVisit.EstimatedArrival);
        Assert.Equal(estimatedDeparture, vesselVisit.EstimatedDeparture);
        Assert.Equal(VesselVisitStatus.InProgress, vesselVisit.Status);
        Assert.Equal(createdBy, vesselVisit.CreatedBy);
        Assert.Empty(vesselVisit.CrewMembers);
        Assert.Empty(vesselVisit.CargoManifests);
    }

    [Fact]
    public void Constructor_WithNullImoNumber_ShouldThrowArgumentException()
    {
        // Arrange
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(1);
        var estimatedDeparture = DateTimeOffset.UtcNow.AddDays(2);
        var createdBy = 123456;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Domain.VesselVisit.VesselVisit(null!, estimatedArrival, estimatedDeparture, createdBy));
        Assert.Contains("IMO number is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithEmptyImoNumber_ShouldThrowArgumentException()
    {
        // Arrange
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(1);
        var estimatedDeparture = DateTimeOffset.UtcNow.AddDays(2);
        var createdBy = 123456;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Domain.VesselVisit.VesselVisit("", estimatedArrival, estimatedDeparture, createdBy));
        Assert.Contains("IMO number is required", exception.Message);
    }

    [Fact]
    public void Constructor_WithDepartureBeforeArrival_ShouldThrowArgumentException()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(2);
        var estimatedDeparture = DateTimeOffset.UtcNow.AddDays(1);
        var createdBy = 123456;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy));
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public void Constructor_WithDepartureEqualToArrival_ShouldThrowArgumentException()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(1);
        var estimatedDeparture = estimatedArrival;
        var createdBy = 123456;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy));
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    #endregion

    #region Crew Member Management Tests

    [Fact]
    public void AddCrewMember_WithValidData_ShouldAddCrewMember()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var name = "John Smith";
        var citizenId = new CitizenID("PT123456");
        var nationality = "PT";

        // Act
        vesselVisit.AddCrewMember(name, citizenId, nationality);

        // Assert
        Assert.Single(vesselVisit.CrewMembers);
        Assert.Contains(vesselVisit.CrewMembers, cm => cm.Name == name && cm.CitizenId.Equals(citizenId));
    }

    [Fact]
    public void AddCrewMember_WithCrewMemberObject_ShouldAddCrewMember()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var crewMember = new CrewMember("John Smith", new CitizenID("PT123456"), "PT");

        // Act
        vesselVisit.AddCrewMember(crewMember);

        // Assert
        Assert.Single(vesselVisit.CrewMembers);
        Assert.Contains(crewMember, vesselVisit.CrewMembers);
    }

    [Fact]
    public void AddCrewMember_WithNullCrewMember_ShouldThrowArgumentNullException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => vesselVisit.AddCrewMember(null!));
    }

    [Fact]
    public void AddCrewMembers_WithMultipleCrewMembers_ShouldAddAllCrewMembers()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var crewMembers = new List<CrewMember>
        {
            new CrewMember("John Smith", new CitizenID("PT123456"), "PT"),
            new CrewMember("Jane Doe", new CitizenID("ES789012"), "ES"),
            new CrewMember("Bob Johnson", new CitizenID("FR345678"), "FR")
        };

        // Act
        vesselVisit.AddCrewMembers(crewMembers);

        // Assert
        Assert.Equal(3, vesselVisit.CrewMembers.Count);
    }

    [Fact]
    public void AddCrewMember_AfterSubmission_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var crewMember = new CrewMember("John Smith", new CitizenID("PT123456"), "PT");

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCrewMember(crewMember));
        Assert.Contains("Cannot modify", exception.Message);
    }

    #endregion

    #region Cargo Manifest Management Tests

    [Fact]
    public void AddCargoManifest_WithLoadingManifest_ShouldAddManifest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        var container = new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3);
        manifest.AddContainer(container);

        // Act
        vesselVisit.AddCargoManifest(manifest);

        // Assert
        Assert.Single(vesselVisit.CargoManifests);
        Assert.Contains(manifest, vesselVisit.CargoManifests);
    }

    [Fact]
    public void AddCargoManifest_WithUnloadingManifest_ShouldAddManifest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Unloading);
        var container = new Container(new ContainerID("DEF456"), "Furniture", CargoType.General, 6, 10, 2);
        manifest.AddContainer(container);

        // Act
        vesselVisit.AddCargoManifest(manifest);

        // Assert
        Assert.Single(vesselVisit.CargoManifests);
        Assert.Contains(manifest, vesselVisit.CargoManifests);
    }

    [Fact]
    public void AddCargoManifest_WithBothLoadingAndUnloading_ShouldAddBothManifests()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var loadingManifest = new CargoManifest(ManifestType.Loading);
        loadingManifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        
        var unloadingManifest = new CargoManifest(ManifestType.Unloading);
        unloadingManifest.AddContainer(new Container(new ContainerID("DEF456"), "Furniture", CargoType.General, 6, 10, 2));

        // Act
        vesselVisit.AddCargoManifest(loadingManifest);
        vesselVisit.AddCargoManifest(unloadingManifest);

        // Assert
        Assert.Equal(2, vesselVisit.CargoManifests.Count);
    }

    [Fact]
    public void AddCargoManifest_WithNullManifest_ShouldThrowArgumentNullException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => vesselVisit.AddCargoManifest(null!));
    }

    [Fact]
    public void AddCargoManifest_WithDuplicateManifestType_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest1 = new CargoManifest(ManifestType.Loading);
        manifest1.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        
        var manifest2 = new CargoManifest(ManifestType.Loading);
        manifest2.AddContainer(new Container(new ContainerID("DEF456"), "Furniture", CargoType.General, 6, 10, 2));
        
        vesselVisit.AddCargoManifest(manifest1);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(manifest2));
        Assert.Contains("already exists", exception.Message);
        Assert.Contains("Loading", exception.Message);
    }

    [Fact]
    public void AddCargoManifest_WithMoreThanTwoManifests_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var loadingManifest = new CargoManifest(ManifestType.Loading);
        loadingManifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        
        var unloadingManifest = new CargoManifest(ManifestType.Unloading);
        unloadingManifest.AddContainer(new Container(new ContainerID("DEF456"), "Furniture", CargoType.General, 6, 10, 2));
        
        var extraManifest = new CargoManifest(ManifestType.Loading);
        extraManifest.AddContainer(new Container(new ContainerID("GHI789"), "Chemicals", CargoType.Hazmat, 7, 12, 4));
        
        vesselVisit.AddCargoManifest(loadingManifest);
        vesselVisit.AddCargoManifest(unloadingManifest);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(extraManifest));
        Assert.Contains("at most 2 cargo manifests", exception.Message);
    }

    [Fact]
    public void AddCargoManifest_AfterSubmission_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(manifest));
        Assert.Contains("Cannot modify", exception.Message);
    }

    [Fact]
    public void RemoveCargoManifest_WithExistingManifest_ShouldRemoveManifest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        vesselVisit.RemoveCargoManifest(ManifestType.Loading);

        // Assert
        Assert.Empty(vesselVisit.CargoManifests);
    }

    [Fact]
    public void RemoveCargoManifest_WithNonExistingManifest_ShouldDoNothing()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        vesselVisit.RemoveCargoManifest(ManifestType.Unloading);

        // Assert
        Assert.Single(vesselVisit.CargoManifests);
    }

    [Fact]
    public void RemoveCargoManifest_AfterSubmission_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.RemoveCargoManifest(ManifestType.Loading));
        Assert.Contains("Cannot modify", exception.Message);
    }

    #endregion

    #region Update Estimated Times Tests

    [Fact]
    public void UpdateEstimatedTimes_WithValidTimes_ShouldUpdateTimes()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var newArrival = DateTimeOffset.UtcNow.AddDays(3);
        var newDeparture = DateTimeOffset.UtcNow.AddDays(4);

        // Act
        vesselVisit.UpdateEstimatedTimes(newArrival, newDeparture);

        // Assert
        Assert.Equal(newArrival, vesselVisit.EstimatedArrival);
        Assert.Equal(newDeparture, vesselVisit.EstimatedDeparture);
    }

    [Fact]
    public void UpdateEstimatedTimes_WithDepartureBeforeArrival_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var newArrival = DateTimeOffset.UtcNow.AddDays(4);
        var newDeparture = DateTimeOffset.UtcNow.AddDays(3);

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => vesselVisit.UpdateEstimatedTimes(newArrival, newDeparture));
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    [Fact]
    public void UpdateEstimatedTimes_AfterSubmission_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var newArrival = DateTimeOffset.UtcNow.AddDays(3);
        var newDeparture = DateTimeOffset.UtcNow.AddDays(4);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.UpdateEstimatedTimes(newArrival, newDeparture));
        Assert.Contains("Cannot modify", exception.Message);
    }

    #endregion

    #region Submit Tests

    [Fact]
    public void Submit_WithValidVesselVisit_ShouldChangeStatusToSubmitted()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        vesselVisit.Submit();

        // Assert
        Assert.Equal(VesselVisitStatus.Submitted, vesselVisit.Status);
    }

    [Fact]
    public void Submit_WithHazmatCargoAndCrew_ShouldSucceed()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Chemicals", CargoType.Hazmat, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);
        vesselVisit.AddCrewMember("John Smith", new CitizenID("PT123456"), "PT");

        // Act
        vesselVisit.Submit();

        // Assert
        Assert.Equal(VesselVisitStatus.Submitted, vesselVisit.Status);
    }

    [Fact]
    public void Submit_WithHazmatCargoWithoutCrew_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Chemicals", CargoType.Hazmat, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Submit());
        Assert.Contains("Crew information is required when handling hazardous cargo", exception.Message);
    }

    [Fact]
    public void Submit_AlreadySubmitted_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Submit());
        Assert.Contains("Only vessel visits in progress can be submitted", exception.Message);
    }

    [Fact]
    public void Submit_AfterApproval_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        vesselVisit.Approve(1, 1);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Submit());
        Assert.Contains("Only vessel visits in progress can be submitted", exception.Message);
    }

    #endregion

    #region Approve Tests

    [Fact]
    public void Approve_WithValidData_ShouldChangeStatusToApproved()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var officerId = 1;
        var dockId = 1;

        // Act
        vesselVisit.Approve(officerId, dockId);

        // Assert
        Assert.Equal(VesselVisitStatus.Approved, vesselVisit.Status);
        Assert.Equal(dockId, vesselVisit.AssignedDockId);
        Assert.Single(vesselVisit.DecisionLog);
    }

    [Fact]
    public void Approve_WithInProgressStatus_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Approve(1, 1));
        Assert.Contains("Only submitted vessel visits can be approved", exception.Message);
    }

    [Fact]
    public void Approve_WithInvalidOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => vesselVisit.Approve(0, 1));
        Assert.Contains("Officer ID must be valid", exception.Message);
    }

    [Fact]
    public void Approve_WithInvalidDockId_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => vesselVisit.Approve(1, 0));
        Assert.Contains("Dock ID must be valid", exception.Message);
    }

    #endregion

    #region Reject Tests

    [Fact]
    public void Reject_WithValidData_ShouldChangeStatusToRejected()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var officerId = 1;
        var rejectionReason = "Incomplete documentation provided by the agent";

        // Act
        vesselVisit.Reject(officerId, rejectionReason);

        // Assert
        Assert.Equal(VesselVisitStatus.Rejected, vesselVisit.Status);
        Assert.Equal(rejectionReason, vesselVisit.RejectionReason);
        Assert.Single(vesselVisit.DecisionLog);
    }

    [Fact]
    public void Reject_WithInProgressStatus_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.Reject(1, "Incomplete documentation"));
        Assert.Contains("Only submitted vessel visits can be rejected", exception.Message);
    }

    [Fact]
    public void Reject_WithInvalidOfficerId_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            vesselVisit.Reject(0, "Incomplete documentation"));
        Assert.Contains("Officer ID must be valid", exception.Message);
    }

    [Fact]
    public void Reject_WithNullReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => vesselVisit.Reject(1, null!));
        Assert.Contains("Rejection reason is required", exception.Message);
    }

    [Fact]
    public void Reject_WithShortReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => vesselVisit.Reject(1, "Short"));
        Assert.Contains("Rejection reason must be at least 10 characters", exception.Message);
    }

    #endregion

    #region Status Change Tests

    [Fact]
    public void ChangeStatus_FromInProgressToSubmitted_ShouldSucceed()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act
        vesselVisit.ChangeStatus(VesselVisitStatus.Submitted);

        // Assert
        Assert.Equal(VesselVisitStatus.Submitted, vesselVisit.Status);
    }

    [Fact]
    public void ChangeStatus_FromInProgressToApproved_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.ChangeStatus(VesselVisitStatus.Approved));
        Assert.Contains("Cannot approve without submission", exception.Message);
    }

    [Fact]
    public void ChangeStatus_FromInProgressToRejected_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.ChangeStatus(VesselVisitStatus.Rejected));
        Assert.Contains("Cannot reject without submission", exception.Message);
    }

    [Fact]
    public void ChangeStatus_FromSubmittedToInProgress_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.ChangeStatus(VesselVisitStatus.InProgress));
        Assert.Contains("Cannot change status back to in progress after submission", exception.Message);
    }

    [Fact]
    public void ChangeStatus_FromApprovedToAnyStatus_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        vesselVisit.Approve(1, 1);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.ChangeStatus(VesselVisitStatus.InProgress));
        Assert.Contains("Cannot change status after", exception.Message);
    }

    [Fact]
    public void ChangeStatus_FromRejectedToAnyStatus_ShouldThrowInvalidOperationException()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        vesselVisit.Reject(1, "Incomplete documentation provided");

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => 
            vesselVisit.ChangeStatus(VesselVisitStatus.InProgress));
        Assert.Contains("Cannot change status after", exception.Message);
    }

    #endregion

    #region Helper Methods Tests

    [Fact]
    public void RequiresCrewInfo_WithHazmatCargo_ShouldReturnTrue()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Chemicals", CargoType.Hazmat, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        var result = vesselVisit.RequiresCrewInfo();

        // Assert
        Assert.True(result);
    }

    [Fact]
    public void RequiresCrewInfo_WithoutHazmatCargo_ShouldReturnFalse()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        var result = vesselVisit.RequiresCrewInfo();

        // Assert
        Assert.False(result);
    }

    [Fact]
    public void RequiresCrewInfo_WithNoManifests_ShouldReturnFalse()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act
        var result = vesselVisit.RequiresCrewInfo();

        // Assert
        Assert.False(result);
    }

    [Fact]
    public void HasCargoManifest_WithExistingManifestType_ShouldReturnTrue()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        var result = vesselVisit.HasCargoManifest(ManifestType.Loading);

        // Assert
        Assert.True(result);
    }

    [Fact]
    public void HasCargoManifest_WithNonExistingManifestType_ShouldReturnFalse()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        var result = vesselVisit.HasCargoManifest(ManifestType.Unloading);

        // Assert
        Assert.False(result);
    }

    [Fact]
    public void GetTotalContainerCount_WithMultipleManifests_ShouldReturnCorrectCount()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        
        var loadingManifest = new CargoManifest(ManifestType.Loading);
        loadingManifest.AddContainer(new Container(new ContainerID("ABC123"), "Electronics", CargoType.Electronics, 5, 8, 3));
        loadingManifest.AddContainer(new Container(new ContainerID("DEF456"), "Furniture", CargoType.General, 6, 10, 2));
        
        var unloadingManifest = new CargoManifest(ManifestType.Unloading);
        unloadingManifest.AddContainer(new Container(new ContainerID("GHI789"), "Chemicals", CargoType.Hazmat, 7, 12, 4));
        
        vesselVisit.AddCargoManifest(loadingManifest);
        vesselVisit.AddCargoManifest(unloadingManifest);

        // Act
        var count = vesselVisit.GetTotalContainerCount();

        // Assert
        Assert.Equal(3, count);
    }

    [Fact]
    public void GetTotalContainerCount_WithNoManifests_ShouldReturnZero()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();

        // Act
        var count = vesselVisit.GetTotalContainerCount();

        // Assert
        Assert.Equal(0, count);
    }

    #endregion

    #region Acceptance Criteria Tests (From README)

    // T1: Create VVN with valid data
    [Fact]
    public void AcceptanceTest_T1_CreateWithValidData_ShouldReturnInProgressStatus()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var estimatedArrival = new DateTimeOffset(2025, 11, 10, 8, 0, 0, TimeSpan.Zero);
        var estimatedDeparture = new DateTimeOffset(2025, 11, 11, 20, 0, 0, TimeSpan.Zero);
        var createdBy = 123456;

        // Act
        var vesselVisit = new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy);

        // Assert
        Assert.Equal(VesselVisitStatus.InProgress, vesselVisit.Status);
        Assert.Equal(imoNumber, vesselVisit.ImoNumber);
        Assert.Equal(estimatedArrival, vesselVisit.EstimatedArrival);
        Assert.Equal(estimatedDeparture, vesselVisit.EstimatedDeparture);
    }

    // T2: Create with invalid ISO 6346 container ID (validated at ContainerID level)
    [Fact]
    public void AcceptanceTest_T2_CreateWithInvalidContainerID_ShouldThrowException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => new ContainerID("INVALID@ID"));
        Assert.Contains("needs to be alphanumeric", exception.Message);
    }

    // T3: Create with invalid dates (departure before arrival)
    [Fact]
    public void AcceptanceTest_T3_CreateWithInvalidDates_ShouldThrowBadRequest()
    {
        // Arrange
        var imoNumber = "IMO 9074729";
        var estimatedArrival = new DateTimeOffset(2025, 11, 11, 20, 0, 0, TimeSpan.Zero);
        var estimatedDeparture = new DateTimeOffset(2025, 11, 10, 8, 0, 0, TimeSpan.Zero);
        var createdBy = 123456;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy));
        Assert.Contains("Estimated departure must be after estimated arrival", exception.Message);
    }

    // T4: Submit complete VVN
    [Fact]
    public void AcceptanceTest_T4_SubmitCompleteVVN_ShouldReturnSubmittedStatus()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Unloading);
        manifest.AddContainer(new Container(new ContainerID("MSKU3881445"), "Refrigerated fruit", CargoType.Reefer, 5, 8, 3));
        manifest.AddContainer(new Container(new ContainerID("CMAU1234567"), "Consumer electronics", CargoType.Electronics, 6, 12, 2));
        vesselVisit.AddCargoManifest(manifest);

        // Act
        vesselVisit.Submit();

        // Assert
        Assert.Equal(VesselVisitStatus.Submitted, vesselVisit.Status);
    }

    // T5: Submit incomplete VVN (Hazmat without crew)
    [Fact]
    public void AcceptanceTest_T5_SubmitIncompleteVVN_HazmatWithoutCrew_ShouldThrowBadRequest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest = new CargoManifest(ManifestType.Loading);
        manifest.AddContainer(new Container(new ContainerID("HAZT1234567"), "Hazardous chemicals", CargoType.Hazmat, 5, 8, 3));
        vesselVisit.AddCargoManifest(manifest);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Submit());
        Assert.Contains("Crew information is required when handling hazardous cargo", exception.Message);
    }

    // T6: Submit VVN already submitted
    [Fact]
    public void AcceptanceTest_T6_SubmitAlreadySubmittedVVN_ShouldThrowBadRequest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.Submit());
        Assert.Contains("Only vessel visits in progress can be submitted", exception.Message);
    }

    // T7: Add duplicate manifest type
    [Fact]
    public void AcceptanceTest_T7_AddDuplicateManifestType_ShouldThrowBadRequest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        var manifest1 = new CargoManifest(ManifestType.Loading);
        manifest1.AddContainer(new Container(new ContainerID("ABC1234567"), "First load", CargoType.General, 5, 8, 3));
        
        var manifest2 = new CargoManifest(ManifestType.Loading);
        manifest2.AddContainer(new Container(new ContainerID("DEF7890123"), "Second load", CargoType.General, 6, 10, 2));
        
        vesselVisit.AddCargoManifest(manifest1);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(manifest2));
        Assert.Contains("already exists", exception.Message);
        Assert.Contains("Loading", exception.Message);
    }

    // T8: Modify VVN after submission
    [Fact]
    public void AcceptanceTest_T8_ModifyVVNAfterSubmission_ShouldThrowForbidden()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        vesselVisit.Submit();
        var newManifest = new CargoManifest(ManifestType.Loading);
        newManifest.AddContainer(new Container(new ContainerID("NEW1234567"), "New cargo", CargoType.General, 5, 8, 3));

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(newManifest));
        Assert.Contains("Cannot modify", exception.Message);
        Assert.Contains("InProgress", exception.Message);
    }

    // T9: Add more than 2 manifests
    [Fact]
    public void AcceptanceTest_T9_AddMoreThan2Manifests_ShouldThrowBadRequest()
    {
        // Arrange
        var vesselVisit = CreateValidVesselVisit();
        
        var loadingManifest = new CargoManifest(ManifestType.Loading);
        loadingManifest.AddContainer(new Container(new ContainerID("LOAD1234567"), "Loading cargo", CargoType.General, 5, 8, 3));
        
        var unloadingManifest = new CargoManifest(ManifestType.Unloading);
        unloadingManifest.AddContainer(new Container(new ContainerID("UNLD1234567"), "Unloading cargo", CargoType.General, 6, 10, 2));
        
        vesselVisit.AddCargoManifest(loadingManifest);
        vesselVisit.AddCargoManifest(unloadingManifest);
        
        // Try to add a third manifest (attempt to add duplicate Loading type)
        var extraManifest = new CargoManifest(ManifestType.Loading);
        extraManifest.AddContainer(new Container(new ContainerID("EXTR1234567"), "Extra cargo", CargoType.General, 7, 12, 4));

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() => vesselVisit.AddCargoManifest(extraManifest));
        Assert.Contains("at most 2 cargo manifests", exception.Message);
    }

    // T10: Create with non-existent vessel (This would be tested at service level, not domain level)
    // This test is for the service layer, not the domain entity

    #endregion

    #region Private Helper Methods

    private Domain.VesselVisit.VesselVisit CreateValidVesselVisit()
    {
        var imoNumber = "IMO 9074729";
        var estimatedArrival = DateTimeOffset.UtcNow.AddDays(1);
        var estimatedDeparture = DateTimeOffset.UtcNow.AddDays(2);
        var createdBy = 123456;
        
        return new Domain.VesselVisit.VesselVisit(imoNumber, estimatedArrival, estimatedDeparture, createdBy);
    }

    #endregion
}
