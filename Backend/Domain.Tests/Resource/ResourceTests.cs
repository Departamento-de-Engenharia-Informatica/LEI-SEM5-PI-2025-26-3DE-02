using Domain.Resource;

namespace Domain.Tests.Resource;

public class ResourceTests
{
    private static ResourceCode DefaultCode => new ResourceCode("CRANE01");
    private static CraneCapacity DefaultCapacity => new CraneCapacity(100);
    private static SetupTime DefaultSetupTime => new SetupTime(30);

    [Fact]
    public void Constructor_WhenValidData_ShouldCreateResourceWithCorrectProperties()
    {
        // Arrange
        var code = new ResourceCode("CRANE01");
        const string description = "Main harbor crane";
        const ResourceKind kind = ResourceKind.Crane_Fixed;
        var capacity = new CraneCapacity(100);
        const string assignedArea = "Area A";
        var setupTime = new SetupTime(30);
        var qualifications = new List<string> { "QUAL001", "QUAL002" };

        // Act
        var resource = new Domain.Resource.Resource(
            code, description, kind, capacity, assignedArea, setupTime, qualifications);

        // Assert
        Assert.Equal(code, resource.Code);
        Assert.Equal(description, resource.Description);
        Assert.Equal(kind, resource.Kind);
        Assert.Equal(capacity, resource.OperationalCapacity);
        Assert.Equal(assignedArea, resource.AssignedArea);
        Assert.Equal(ResourceStatus.Active, resource.Status);
        Assert.Equal(setupTime, resource.SetupTime);
        Assert.Equal(2, resource.RequiredQualificationCodes.Count);
        Assert.Contains("QUAL001", resource.RequiredQualificationCodes);
        Assert.Contains("QUAL002", resource.RequiredQualificationCodes);
    }

    [Fact]
    public void Constructor_WhenCodeIsNull_ShouldThrowArgumentNullException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentNullException>(() =>
            new Domain.Resource.Resource(
                null!, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
                "Area A", DefaultSetupTime, new List<string>()));
        
        Assert.Contains("Resource code is required", exception.Message);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_WhenDescriptionIsInvalid_ShouldThrowArgumentException(
        string invalidDescription)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            new Domain.Resource.Resource(
                DefaultCode, invalidDescription, ResourceKind.Crane_Fixed, DefaultCapacity, 
                "Area A", DefaultSetupTime, new List<string>()));
        
        Assert.Contains("Description is required", exception.Message);
    }

    [Fact]
    public void Constructor_WhenOperationalCapacityIsNull_ShouldThrowArgumentNullException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentNullException>(() =>
            new Domain.Resource.Resource(
                DefaultCode, "Description", ResourceKind.Crane_Fixed, null!, 
                "Area A", DefaultSetupTime, new List<string>()));
        
        Assert.Contains("Operational capacity is required", exception.Message);
    }

    [Fact]
    public void Constructor_WhenSetupTimeIsNull_ShouldThrowArgumentNullException()
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentNullException>(() =>
            new Domain.Resource.Resource(
                DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
                "Area A", null!, new List<string>()));
        
        Assert.Contains("Setup time is required", exception.Message);
    }

    [Fact]
    public void Constructor_WhenAssignedAreaIsNull_ShouldCreateResourceWithNullArea()
    {
        // Act
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            null, DefaultSetupTime, new List<string>());

        // Assert
        Assert.Null(resource.AssignedArea);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_WhenAssignedAreaIsWhitespace_ShouldSetToNull(string whitespace)
    {
        // Act
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            whitespace, DefaultSetupTime, new List<string>());

        // Assert
        Assert.Null(resource.AssignedArea);
    }

    [Fact]
    public void Constructor_WhenQualificationsIsNull_ShouldCreateEmptyList()
    {
        // Act
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, null!);

        // Assert
        Assert.Empty(resource.RequiredQualificationCodes);
    }

    [Fact]
    public void Constructor_ShouldSetStatusToActive()
    {
        // Act
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Assert
        Assert.Equal(ResourceStatus.Active, resource.Status);
    }

    [Fact]
    public void ChangeDescription_WhenValid_ShouldUpdateDescription()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Original", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeDescription("Updated description");

        // Assert
        Assert.Equal("Updated description", resource.Description);
    }

    [Theory]
    [InlineData("  Updated description  ", "Updated description")]
    public void ChangeDescription_ShouldTrimWhitespace(string input, string expected)
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Original", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeDescription(input);

        // Assert
        Assert.Equal(expected, resource.Description);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void ChangeDescription_WhenInvalid_ShouldThrowArgumentException(string invalidDescription)
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Original", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            resource.ChangeDescription(invalidDescription));
        
        Assert.Contains("Description is required", exception.Message);
    }

    [Fact]
    public void ChangeKind_ShouldUpdateKind()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeKind(ResourceKind.Crane_Mobile);

        // Assert
        Assert.Equal(ResourceKind.Crane_Mobile, resource.Kind);
    }

    [Fact]
    public void ChangeOperationalCapacity_WhenValid_ShouldUpdateCapacity()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());
        var newCapacity = new CraneCapacity(200);

        // Act
        resource.ChangeOperationalCapacity(newCapacity);

        // Assert
        Assert.Equal(newCapacity, resource.OperationalCapacity);
    }

    [Fact]
    public void ChangeOperationalCapacity_WhenNull_ShouldThrowArgumentNullException()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act & Assert
        var exception = Assert.Throws<ArgumentNullException>(() => 
            resource.ChangeOperationalCapacity(null!));
        
        Assert.Contains("Operational capacity is required", exception.Message);
    }

    [Fact]
    public void ChangeAssignedArea_WhenValid_ShouldUpdateArea()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeAssignedArea("Area B");

        // Assert
        Assert.Equal("Area B", resource.AssignedArea);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ChangeAssignedArea_WhenNullOrWhitespace_ShouldSetToNull(string? area)
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeAssignedArea(area);

        // Assert
        Assert.Null(resource.AssignedArea);
    }

    [Fact]
    public void ChangeStatus_ShouldUpdateStatus()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.ChangeStatus(ResourceStatus.UnderMaintenance);

        // Assert
        Assert.Equal(ResourceStatus.UnderMaintenance, resource.Status);
    }

    [Fact]
    public void Deactivate_WhenActive_ShouldSetStatusToInactive()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.Deactivate();

        // Assert
        Assert.Equal(ResourceStatus.Inactive, resource.Status);
    }

    [Fact]
    public void Deactivate_WhenAlreadyInactive_ShouldThrowArgumentException()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());
        resource.Deactivate();

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => resource.Deactivate());
        Assert.Contains("already inactive", exception.Message);
    }

    [Fact]
    public void Activate_WhenInactive_ShouldSetStatusToActive()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());
        resource.Deactivate();

        // Act
        resource.Activate();

        // Assert
        Assert.Equal(ResourceStatus.Active, resource.Status);
    }

    [Fact]
    public void Activate_WhenAlreadyActive_ShouldThrowArgumentException()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => resource.Activate());
        Assert.Contains("already active", exception.Message);
    }

    [Fact]
    public void SetUnderMaintenance_ShouldSetStatusToUnderMaintenance()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.SetUnderMaintenance();

        // Assert
        Assert.Equal(ResourceStatus.UnderMaintenance, resource.Status);
    }

    [Fact]
    public void ChangeSetupTime_WhenValid_ShouldUpdateSetupTime()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());
        var newSetupTime = new SetupTime(60);

        // Act
        resource.ChangeSetupTime(newSetupTime);

        // Assert
        Assert.Equal(newSetupTime, resource.SetupTime);
    }

    [Fact]
    public void ChangeSetupTime_WhenNull_ShouldThrowArgumentNullException()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act & Assert
        var exception = Assert.Throws<ArgumentNullException>(() => 
            resource.ChangeSetupTime(null!));
        
        Assert.Contains("Setup time is required", exception.Message);
    }

    [Fact]
    public void ChangeRequiredQualifications_WhenValid_ShouldUpdateQualifications()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string> { "QUAL001" });
        var newQualifications = new List<string> { "QUAL002", "QUAL003" };

        // Act
        resource.ChangeRequiredQualifications(newQualifications);

        // Assert
        Assert.Equal(2, resource.RequiredQualificationCodes.Count);
        Assert.Contains("QUAL002", resource.RequiredQualificationCodes);
        Assert.Contains("QUAL003", resource.RequiredQualificationCodes);
        Assert.DoesNotContain("QUAL001", resource.RequiredQualificationCodes);
    }

    [Fact]
    public void ChangeRequiredQualifications_WhenNull_ShouldSetEmptyList()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string> { "QUAL001" });

        // Act
        resource.ChangeRequiredQualifications(null!);

        // Assert
        Assert.Empty(resource.RequiredQualificationCodes);
    }

    [Fact]
    public void AddRequiredQualification_WhenValid_ShouldAddQualification()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act
        resource.AddRequiredQualification("QUAL001");

        // Assert
        Assert.Single(resource.RequiredQualificationCodes);
        Assert.Contains("QUAL001", resource.RequiredQualificationCodes);
    }

    [Fact]
    public void AddRequiredQualification_WhenDuplicate_ShouldNotAddAgain()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string> { "QUAL001" });

        // Act
        resource.AddRequiredQualification("QUAL001");

        // Assert
        Assert.Single(resource.RequiredQualificationCodes);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void AddRequiredQualification_WhenInvalid_ShouldThrowArgumentException(
        string invalidQualification)
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() => 
            resource.AddRequiredQualification(invalidQualification));
        
        Assert.Contains("cannot be empty", exception.Message);
    }

    [Fact]
    public void RemoveRequiredQualification_WhenExists_ShouldRemoveQualification()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string> { "QUAL001", "QUAL002" });

        // Act
        resource.RemoveRequiredQualification("QUAL001");

        // Assert
        Assert.Single(resource.RequiredQualificationCodes);
        Assert.DoesNotContain("QUAL001", resource.RequiredQualificationCodes);
        Assert.Contains("QUAL002", resource.RequiredQualificationCodes);
    }

    [Fact]
    public void RemoveRequiredQualification_WhenNotExists_ShouldNotThrow()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string> { "QUAL001" });

        // Act
        resource.RemoveRequiredQualification("QUAL002");

        // Assert
        Assert.Single(resource.RequiredQualificationCodes);
        Assert.Contains("QUAL001", resource.RequiredQualificationCodes);
    }

    [Fact]
    public void Constructor_ShouldSetCreatedAtAndUpdatedAt()
    {
        // Act
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());

        // Assert
        Assert.True(resource.CreatedAt <= DateTime.UtcNow);
        Assert.True(resource.UpdatedAt <= DateTime.UtcNow);
    }

    [Fact]
    public void ChangeMethods_ShouldUpdateUpdatedAt()
    {
        // Arrange
        var resource = new Domain.Resource.Resource(
            DefaultCode, "Description", ResourceKind.Crane_Fixed, DefaultCapacity, 
            "Area A", DefaultSetupTime, new List<string>());
        var originalUpdatedAt = resource.UpdatedAt;
        
        // Small delay to ensure timestamp difference
        Thread.Sleep(10);

        // Act
        resource.ChangeDescription("New Description");

        // Assert
        Assert.True(resource.UpdatedAt > originalUpdatedAt);
    }
}
