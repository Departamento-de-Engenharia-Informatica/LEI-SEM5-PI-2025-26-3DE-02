using Application.Resource;
using Application.Resource.Dtos;
using Domain.Common;
using Domain.Resource;
using Domain.Shared;
using Infrastructure;
using Infrastructure.Resource;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.Resource;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = aplicação
/// Black-box functional integration tests with SUT = Application (Service + Repository + Database)
/// Uses in-memory database to test the full application stack without external dependencies
/// </summary>
[Trait("SUT", "Aplicação")]
public class ResourceApplicationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IResourceRepository _resourceRepository = null!;
    private ResourceService _service = null!;
    private IUnitOfWork _unitOfWork = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _resourceRepository = new ResourceRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _service = new ResourceService(_resourceRepository, _unitOfWork);
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    #region Create Resource Tests

    [Fact]
    public async Task CreateResource_WithCraneCapacity_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "CRANE001",
            Description: "Main harbor crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: new List<string> { "QUAL001" },
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act
        var result = await _service.CreateResource(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("CRANE001", result.Code);
        Assert.Equal("Main harbor crane", result.Description);
        Assert.Equal(ResourceKind.Crane_Fixed, result.Kind);
        Assert.Equal("100 containers/hour", result.OperationalCapacity);
        Assert.Equal(ResourceStatus.Active, result.Status);

        // Verify persistence
        var retrieved = await _context.Resources.FirstOrDefaultAsync(r => r.Code.Value == "CRANE001");
        Assert.NotNull(retrieved);
        Assert.Equal("Main harbor crane", retrieved.Description);
    }

    [Fact]
    public async Task CreateResource_WithTruckCapacity_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "TRUCK001",
            Description: "Cargo truck",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: new List<string> { "QUAL002" },
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        );

        // Act
        var result = await _service.CreateResource(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("TRUCK001", result.Code);
        Assert.Equal(ResourceKind.Truck, result.Kind);
        Assert.Equal("5 containers/trip, 40 km/h", result.OperationalCapacity);

        // Verify persistence
        var retrieved = await _context.Resources.FirstOrDefaultAsync(r => r.Code.Value == "TRUCK001");
        Assert.NotNull(retrieved);
    }

    [Fact]
    public async Task CreateResource_WithGenericCapacity_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "OTHER001",
            Description: "Forklift",
            Kind: ResourceKind.Other,
            AssignedArea: null,
            SetupTimeMinutes: 10,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: "Standard operational capacity"
        );

        // Act
        var result = await _service.CreateResource(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("OTHER001", result.Code);
        Assert.Equal("Standard operational capacity", result.OperationalCapacity);

        // Verify persistence
        var retrieved = await _context.Resources.FirstOrDefaultAsync(r => r.Code.Value == "OTHER001");
        Assert.NotNull(retrieved);
    }

    [Fact]
    public async Task CreateResource_DuplicateCode_ThrowsConflictException()
    {
        // Arrange
        var dto1 = new CreateResourceDto(
            Code: "CRANE002",
            Description: "First crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        var dto2 = new CreateResourceDto(
            Code: "CRANE002", // Same code
            Description: "Second crane",
            Kind: ResourceKind.Crane_Mobile,
            AssignedArea: "Area B",
            SetupTimeMinutes: 25,
            RequiredQualificationCodes: null,
            ContainersPerHour: 80,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        await _service.CreateResource(dto1);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictHttpException>(() => _service.CreateResource(dto2));
    }

    [Fact]
    public async Task CreateResource_CraneWithoutContainersPerHour_ThrowsBadRequestException()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "CRANE003",
            Description: "Crane without capacity",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: null, // Missing required field
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestHttpException>(() => _service.CreateResource(dto));
    }

    [Fact]
    public async Task CreateResource_TruckWithoutRequiredFields_ThrowsBadRequestException()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "TRUCK002",
            Description: "Truck without capacity",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: null, // Missing required field
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        );

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestHttpException>(() => _service.CreateResource(dto));
    }

    [Fact]
    public async Task CreateResource_WithNullQualifications_CreatesWithEmptyList()
    {
        // Arrange
        var dto = new CreateResourceDto(
            Code: "CRANE004",
            Description: "Crane without qualifications",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act
        var result = await _service.CreateResource(dto);

        // Assert
        Assert.NotNull(result.RequiredQualificationCodes);
        Assert.Empty(result.RequiredQualificationCodes);
    }

    #endregion

    #region Update Resource Tests

    [Fact]
    public async Task UpdateResource_CompleteFlow_PersistsChanges()
    {
        // Arrange - Create resource first
        var createDto = new CreateResourceDto(
            Code: "CRANE005",
            Description: "Original description",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: new List<string> { "QUAL001" },
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        var created = await _service.CreateResource(createDto);

        var updateDto = new UpdateResourceDto(
            Description: "Updated description",
            Kind: ResourceKind.Crane_Mobile,
            AssignedArea: "Area B",
            SetupTimeMinutes: 45,
            RequiredQualificationCodes: new List<string> { "QUAL002", "QUAL003" },
            ContainersPerHour: 150,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act
        var result = await _service.UpdateResource(created.Id, updateDto);

        // Assert
        Assert.Equal("Updated description", result.Description);
        Assert.Equal(ResourceKind.Crane_Mobile, result.Kind);
        Assert.Equal("Area B", result.AssignedArea);
        Assert.Equal(45, result.SetupTimeMinutes);
        Assert.Equal(2, result.RequiredQualificationCodes.Count);
        Assert.Equal("150 containers/hour", result.OperationalCapacity);

        // Verify persistence
        var retrieved = await _context.Resources.FirstOrDefaultAsync(r => r.Id.AsInt() == created.Id);
        Assert.NotNull(retrieved);
        Assert.Equal("Updated description", retrieved.Description);
    }

    [Fact]
    public async Task UpdateResource_ChangeKindFromCraneToTruck_UpdatesCapacity()
    {
        // Arrange - Create crane
        var createDto = new CreateResourceDto(
            Code: "RESOURCE001",
            Description: "Original crane",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        var created = await _service.CreateResource(createDto);

        // Update to truck
        var updateDto = new UpdateResourceDto(
            Description: "Now a truck",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        );

        // Act
        var result = await _service.UpdateResource(created.Id, updateDto);

        // Assert
        Assert.Equal(ResourceKind.Truck, result.Kind);
        Assert.Equal("5 containers/trip, 40 km/h", result.OperationalCapacity);
    }

    [Fact]
    public async Task UpdateResource_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var updateDto = new UpdateResourceDto(
            Description: "Updated description",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.UpdateResource(999, updateDto));
    }

    [Fact]
    public async Task UpdateResource_ClearAssignedArea_SetsToNull()
    {
        // Arrange - Create resource with area
        var createDto = new CreateResourceDto(
            Code: "CRANE006",
            Description: "Crane with area",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        var created = await _service.CreateResource(createDto);

        // Update with null area
        var updateDto = new UpdateResourceDto(
            Description: "Crane without area",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: null,
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );

        // Act
        var result = await _service.UpdateResource(created.Id, updateDto);

        // Assert
        Assert.Null(result.AssignedArea);
    }

    #endregion

    #region Update Status Tests

    [Fact]
    public async Task UpdateResourceStatus_ToInactive_UpdatesStatus()
    {
        // Arrange - Create resource
        var createDto = new CreateResourceDto(
            Code: "CRANE007",
            Description: "Crane to deactivate",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        var created = await _service.CreateResource(createDto);

        var statusDto = new UpdateResourceStatusDto(ResourceStatus.Inactive);

        // Act
        await _service.UpdateResourceStatus(created.Id, statusDto);

        // Assert
        var retrieved = await _service.GetResourceById(created.Id);
        Assert.Equal(ResourceStatus.Inactive, retrieved.Status);
    }

    [Fact]
    public async Task UpdateResourceStatus_ToUnderMaintenance_UpdatesStatus()
    {
        // Arrange - Create resource
        var createDto = new CreateResourceDto(
            Code: "CRANE008",
            Description: "Crane for maintenance",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        );
        var created = await _service.CreateResource(createDto);

        var statusDto = new UpdateResourceStatusDto(ResourceStatus.UnderMaintenance);

        // Act
        await _service.UpdateResourceStatus(created.Id, statusDto);

        // Assert
        var retrieved = await _service.GetResourceById(created.Id);
        Assert.Equal(ResourceStatus.UnderMaintenance, retrieved.Status);
    }

    [Fact]
    public async Task UpdateResourceStatus_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var statusDto = new UpdateResourceStatusDto(ResourceStatus.Inactive);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => 
            _service.UpdateResourceStatus(999, statusDto));
    }

    #endregion

    #region Query Tests

    [Fact]
    public async Task GetAllResources_ReturnsAllPersistedResources()
    {
        // Arrange - Create multiple resources
        await _service.CreateResource(new CreateResourceDto(
            Code: "QUERY001",
            Description: "Query crane 1",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "QUERY002",
            Description: "Query truck 1",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.GetAllResources();

        // Assert
        Assert.True(result.Count >= 2);
        Assert.Contains(result, r => r.Code == "QUERY001");
        Assert.Contains(result, r => r.Code == "QUERY002");
    }

    [Fact]
    public async Task GetResourceById_ReturnsCorrectResource()
    {
        // Arrange
        var created = await _service.CreateResource(new CreateResourceDto(
            Code: "GETBYID001",
            Description: "Get by id test",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.GetResourceById(created.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("GETBYID001", result.Code);
        Assert.Equal(created.Id, result.Id);
    }

    [Fact]
    public async Task GetResourceById_NonExistentId_ThrowsNotFoundException()
    {
        // Act & Assert
        await Assert.ThrowsAsync<NotFoundHttpException>(() => _service.GetResourceById(999));
    }

    [Fact]
    public async Task SearchResources_ByCode_ReturnsMatchingResources()
    {
        // Arrange
        await _service.CreateResource(new CreateResourceDto(
            Code: "SEARCH001",
            Description: "First search resource",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "SEARCH002",
            Description: "Second search resource",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.SearchResources("SEARCH", null, null, null, null);

        // Assert
        Assert.True(result.Count >= 2);
        Assert.All(result, r => Assert.Contains("SEARCH", r.Code));
    }

    [Fact]
    public async Task SearchResources_ByKind_ReturnsOnlyCranes()
    {
        // Arrange
        await _service.CreateResource(new CreateResourceDto(
            Code: "KINDCRANE001",
            Description: "Crane for kind search",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "KINDTRUCK001",
            Description: "Truck for kind search",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.SearchResources(null, null, ResourceKind.Crane_Fixed, null, null);

        // Assert
        Assert.NotEmpty(result);
        Assert.All(result, r => Assert.Equal(ResourceKind.Crane_Fixed, r.Kind));
    }

    [Fact]
    public async Task SearchResources_ByStatus_ReturnsOnlyActive()
    {
        // Arrange
        var created1 = await _service.CreateResource(new CreateResourceDto(
            Code: "STATUS001",
            Description: "Active resource",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        var created2 = await _service.CreateResource(new CreateResourceDto(
            Code: "STATUS002",
            Description: "Resource to deactivate",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Deactivate second resource
        await _service.UpdateResourceStatus(created2.Id, new UpdateResourceStatusDto(ResourceStatus.Inactive));

        // Act
        var result = await _service.SearchResources(null, null, null, ResourceStatus.Active, null);

        // Assert
        Assert.Contains(result, r => r.Code == "STATUS001");
        Assert.DoesNotContain(result, r => r.Code == "STATUS002");
    }

    [Fact]
    public async Task SearchResources_ByAssignedArea_ReturnsMatchingResources()
    {
        // Arrange
        await _service.CreateResource(new CreateResourceDto(
            Code: "AREA001",
            Description: "Resource in Area A",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "AREA002",
            Description: "Resource in Area B",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.SearchResources(null, null, null, null, "Area A");

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, r => r.Code == "AREA001");
        Assert.DoesNotContain(result, r => r.Code == "AREA002");
    }

    [Fact]
    public async Task SearchResources_ByDescription_ReturnsMatchingResources()
    {
        // Arrange
        await _service.CreateResource(new CreateResourceDto(
            Code: "DESC001",
            Description: "Harbor crane for containers",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "DESC002",
            Description: "Mobile crane for heavy lifting",
            Kind: ResourceKind.Crane_Mobile,
            AssignedArea: "Area B",
            SetupTimeMinutes: 45,
            RequiredQualificationCodes: null,
            ContainersPerHour: 80,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        // Act
        var result = await _service.SearchResources(null, "containers", null, null, null);

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, r => r.Code == "DESC001");
        Assert.DoesNotContain(result, r => r.Code == "DESC002");
    }

    [Fact]
    public async Task SearchResources_WithMultipleCriteria_ReturnsMatchingResources()
    {
        // Arrange
        await _service.CreateResource(new CreateResourceDto(
            Code: "MULTI001",
            Description: "Active crane in Area A",
            Kind: ResourceKind.Crane_Fixed,
            AssignedArea: "Area A",
            SetupTimeMinutes: 30,
            RequiredQualificationCodes: null,
            ContainersPerHour: 100,
            ContainersPerTrip: null,
            AverageSpeedKmPerHour: null,
            CapacityDescription: null
        ));

        await _service.CreateResource(new CreateResourceDto(
            Code: "MULTI002",
            Description: "Active truck in Area B",
            Kind: ResourceKind.Truck,
            AssignedArea: "Area B",
            SetupTimeMinutes: 15,
            RequiredQualificationCodes: null,
            ContainersPerHour: null,
            ContainersPerTrip: 5,
            AverageSpeedKmPerHour: 40,
            CapacityDescription: null
        ));

        // Act - Search for cranes in Area A
        var result = await _service.SearchResources(null, null, ResourceKind.Crane_Fixed, ResourceStatus.Active, "Area A");

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, r => r.Code == "MULTI001");
        Assert.DoesNotContain(result, r => r.Code == "MULTI002");
    }

    #endregion
}
