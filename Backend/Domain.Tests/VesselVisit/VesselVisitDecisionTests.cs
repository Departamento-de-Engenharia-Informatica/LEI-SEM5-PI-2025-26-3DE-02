using Domain.VesselVisit;

namespace Domain.Tests.VesselVisit;

public class VesselVisitDecisionTests
{
    #region Constructor Tests - Approved

    [Fact]
    public void Constructor_WithApprovedDecision_ShouldCreateDecision()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Approved;
        var officerId = 123;
        var dockId = 5;

        // Act
        var decision = new VesselVisitDecision(vesselVisitId, decisionType, officerId, dockId);

        // Assert
        Assert.Equal(vesselVisitId, decision.VesselVisitId);
        Assert.Equal(decisionType, decision.DecisionType);
        Assert.Equal(officerId, decision.OfficerId);
        Assert.Equal(dockId, decision.AssignedDockId);
        Assert.Null(decision.RejectionReason);
    }

    [Fact]
    public void Constructor_WithApprovedDecisionWithoutDock_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Approved;
        var officerId = 123;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId));
        Assert.Contains("Approved decisions must have an assigned dock", exception.Message);
    }

    [Fact]
    public void Constructor_WithApprovedDecisionWithNullDock_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Approved;
        var officerId = 123;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId, null));
        Assert.Contains("Approved decisions must have an assigned dock", exception.Message);
    }

    #endregion

    #region Constructor Tests - Rejected

    [Fact]
    public void Constructor_WithRejectedDecision_ShouldCreateDecision()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;
        var rejectionReason = "Incomplete documentation provided by the agent";

        // Act
        var decision = new VesselVisitDecision(vesselVisitId, decisionType, officerId, null, rejectionReason);

        // Assert
        Assert.Equal(vesselVisitId, decision.VesselVisitId);
        Assert.Equal(decisionType, decision.DecisionType);
        Assert.Equal(officerId, decision.OfficerId);
        Assert.Null(decision.AssignedDockId);
        Assert.Equal(rejectionReason, decision.RejectionReason);
    }

    [Fact]
    public void Constructor_WithRejectedDecisionWithoutReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId));
        Assert.Contains("Rejected decisions must have a rejection reason", exception.Message);
    }

    [Fact]
    public void Constructor_WithRejectedDecisionWithNullReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId, null, null));
        Assert.Contains("Rejected decisions must have a rejection reason", exception.Message);
    }

    [Fact]
    public void Constructor_WithRejectedDecisionWithEmptyReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId, null, ""));
        Assert.Contains("Rejected decisions must have a rejection reason", exception.Message);
    }

    [Fact]
    public void Constructor_WithRejectedDecisionWithShortReason_ShouldThrowArgumentException()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;
        var shortReason = "Bad";

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            new VesselVisitDecision(vesselVisitId, decisionType, officerId, null, shortReason));
        Assert.Contains("Rejection reason must be at least 10 characters", exception.Message);
    }

    [Fact]
    public void Constructor_WithRejectedDecisionWithValidReason_ShouldSucceed()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var decisionType = DecisionType.Rejected;
        var officerId = 123;
        var validReason = "Valid reason";

        // Act
        var decision = new VesselVisitDecision(vesselVisitId, decisionType, officerId, null, validReason);

        // Assert
        Assert.Equal(validReason, decision.RejectionReason);
    }

    #endregion

    #region DecisionTimestamp Tests

    [Fact]
    public void Constructor_ShouldSetDecisionTimestamp()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var beforeCreation = DateTime.UtcNow;

        // Act
        var decision = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, 123, 5);
        var afterCreation = DateTime.UtcNow;

        // Assert
        Assert.True(decision.DecisionTimestamp >= beforeCreation);
        Assert.True(decision.DecisionTimestamp <= afterCreation);
    }

    #endregion

    #region Different Officer IDs Tests

    [Fact]
    public void Constructor_WithDifferentOfficerIds_ShouldCreateDecisions()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var officerId1 = 1;
        var officerId2 = 999;
        var officerId3 = 12345;

        // Act
        var decision1 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, officerId1, 5);
        var decision2 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, officerId2, 5);
        var decision3 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, officerId3, 5);

        // Assert
        Assert.Equal(officerId1, decision1.OfficerId);
        Assert.Equal(officerId2, decision2.OfficerId);
        Assert.Equal(officerId3, decision3.OfficerId);
    }

    #endregion

    #region Different Dock IDs Tests

    [Fact]
    public void Constructor_WithDifferentDockIds_ShouldCreateDecisions()
    {
        // Arrange
        var vesselVisitId = new VesselVisitId(1);
        var dockId1 = 1;
        var dockId2 = 5;
        var dockId3 = 99;

        // Act
        var decision1 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, 123, dockId1);
        var decision2 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, 123, dockId2);
        var decision3 = new VesselVisitDecision(vesselVisitId, DecisionType.Approved, 123, dockId3);

        // Assert
        Assert.Equal(dockId1, decision1.AssignedDockId);
        Assert.Equal(dockId2, decision2.AssignedDockId);
        Assert.Equal(dockId3, decision3.AssignedDockId);
    }

    #endregion
}

