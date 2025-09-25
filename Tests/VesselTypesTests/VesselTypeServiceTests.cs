using Backend.Domain.Vessels;
using Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Tests;

[TestClass]
public class VesselTypeServiceTests
{
    private ApplicationDbContext _context = null!;
    private VesselTypeService _service = null!;

    [TestInitialize]
    public void Setup()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()) // BD isolada por teste
            .Options;

        _context = new ApplicationDbContext(options);
        _service = new VesselTypeService(_context);
    }

    [TestMethod]
    public async Task RegisterVesselType_WithValidDTO_AddsVesselType()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO
        {
            Name = "Cargo",
            Description = "Large cargo vessel",
            Capacity = 200,
            MaxNumberOfRows = 10,
            MaxNumberOfBays = 5,
            MaxNumberOfTiers = 3
        };

        // Act
        var result = await _service.RegisterVesselType(dto);

        // Assert
        Assert.IsNotNull(result);
        Assert.AreEqual("Cargo", result.Name);
        Assert.AreEqual(1, _context.VesselTypes.Count());
    }

    [TestMethod]
    public async Task RegisterVesselType_WithDuplicateName_ReturnsNull()
    {
        // Arrange
        var dto1 = new CreatingVesselTypeDTO { Name = "Tanker", Description = "Fuel", Capacity = 100, MaxNumberOfRows = 5, MaxNumberOfBays = 2, MaxNumberOfTiers = 1 };
        var dto2 = new CreatingVesselTypeDTO { Name = "Tanker", Description = "Different", Capacity = 150, MaxNumberOfRows = 6, MaxNumberOfBays = 3, MaxNumberOfTiers = 2 };

        await _service.RegisterVesselType(dto1);

        // Act
        var result = await _service.RegisterVesselType(dto2);

        // Assert
        Assert.IsNull(result);
        Assert.AreEqual(1, _context.VesselTypes.Count());
    }

    [TestMethod]
    public async Task GetVesselTypes_ReturnsCorrectEntity()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO { Name = "Fishing", Description = "Small fishing boat", Capacity = 20, MaxNumberOfRows = 2, MaxNumberOfBays = 1, MaxNumberOfTiers = 1 };
        var created = await _service.RegisterVesselType(dto);

        // Act
        var found = await _service.GetVesselTypes();

        // Assert
        Assert.IsNotNull(found);
    }

    [TestMethod]
    public async Task GetVesselTypeById_ReturnsCorrectEntity()
    {
        // Arrange
        var dto = new CreatingVesselTypeDTO { Name = "Fishing", Description = "Small fishing boat", Capacity = 20, MaxNumberOfRows = 2, MaxNumberOfBays = 1, MaxNumberOfTiers = 1 };
        var created = await _service.RegisterVesselType(dto);

        // Act
        var found = await _service.GetVesselTypeById(created!.Id);

        // Assert
        Assert.IsNotNull(found);
        Assert.AreEqual("Fishing", found!.Name);
    }

    [TestMethod]
    public async Task SearchVesselTypes_ByName_ReturnsMatches()
    {
        // Arrange
        await _service.RegisterVesselType(new CreatingVesselTypeDTO { Name = "Container", Description = "Big ship", Capacity = 500, MaxNumberOfRows = 20, MaxNumberOfBays = 10, MaxNumberOfTiers = 5 });
        await _service.RegisterVesselType(new CreatingVesselTypeDTO { Name = "Tugboat", Description = "Harbor helper", Capacity = 50, MaxNumberOfRows = 5, MaxNumberOfBays = 2, MaxNumberOfTiers = 1 });

        // Act
        var results = await _service.SearchVesselTypes("contain");

        // Assert
        Assert.AreEqual(1, results.Count);
        Assert.AreEqual("Container", results[0].Name);
    }

    [TestMethod]
    public async Task UpdateVesselType_WithValidDTO_UpdatesEntity()
    {
        // Arrange
        var created = await _service.RegisterVesselType(new CreatingVesselTypeDTO
        {
            Name = "OldName",
            Description = "OldDesc",
            Capacity = 10,
            MaxNumberOfRows = 2,
            MaxNumberOfBays = 1,
            MaxNumberOfTiers = 1
        });

        var updateDto = new VesselTypeDTO("NewName", "NewDesc", 99, 9, 9, 9);

        // Act
        var updated = await _service.UpdateVesselType(created!.Id, updateDto);

        // Assert
        Assert.IsNotNull(updated);
        Assert.AreEqual("NewName", updated!.Name);
        Assert.AreEqual("NewDesc", updated.Description);
    }
}
