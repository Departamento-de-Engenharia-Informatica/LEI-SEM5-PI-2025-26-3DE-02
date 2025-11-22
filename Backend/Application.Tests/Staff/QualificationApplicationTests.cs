using Application.Staff;
using Application.Staff.Dtos;
using Domain.Staff;
using Domain.Shared;
using Infrastructure;
using Infrastructure.Staff;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.Staff;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = aplicação
/// Black-box functional integration tests with SUT = Application (Service + Repository + Database)
/// Uses in-memory database to test the full application stack without external dependencies
/// </summary>
/// <summary>
/// Testes funcionais de caixa opaca com SUT = aplicação
/// Black-box functional tests with SUT = Aplicação
/// </summary>
[Trait("SUT", "Aplicação")]
public class QualificationApplicationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IQualificationRepository _repository = null!;
    private IUnitOfWork _unitOfWork = null!;
    private QualificationService _service = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _repository = new QualificationRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _service = new QualificationService(_repository, _unitOfWork);
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task CreateQualification_ValidDto_PersistsToDatabase()
    {
        // Arrange
        var dto = new CreateQualificationDto("FORKLIFT", "Forklift Driver License");

        // Act
        var result = await _service.CreateQualificationAsync(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("FORKLIFT", result.Code);
        Assert.Equal("Forklift Driver License", result.Name);
        
        var retrieved = await _repository.GetByIdAsync(result.Id);
        Assert.NotNull(retrieved);
        Assert.Equal("FORKLIFT", retrieved.Code);
    }

    [Fact]
    public async Task CreateQualification_DuplicateCode_ThrowsException()
    {
        // Arrange
        var dto1 = new CreateQualificationDto("DUP_CODE", "First");
        await _service.CreateQualificationAsync(dto1);

        var dto2 = new CreateQualificationDto("DUP_CODE", "Second");

        // Act & Assert
        await Assert.ThrowsAsync<QualificationAlreadyExistsException>(
            async () => await _service.CreateQualificationAsync(dto2)
        );
    }

    [Fact]
    public async Task CreateQualification_EmptyCode_ThrowsArgumentException()
    {
        var dto = new CreateQualificationDto("", "Name");
        await Assert.ThrowsAsync<ArgumentException>(
            async () => await _service.CreateQualificationAsync(dto)
        );
    }

    [Fact]
    public async Task CreateQualification_EmptyName_ThrowsArgumentException()
    {
        var dto = new CreateQualificationDto("CODE", "");
        await Assert.ThrowsAsync<ArgumentException>(
            async () => await _service.CreateQualificationAsync(dto)
        );
    }

    [Fact]
    public async Task UpdateQualification_ValidDto_PersistsChanges()
    {
        // Arrange - Create qualification
        var createDto = new CreateQualificationDto("ORIG_CODE", "Original Name");
        var created = await _service.CreateQualificationAsync(createDto);

        var updateDto = new UpdateQualificationDto(
            Guid.Parse(created.Id.AsString()),
            "UPDATED_CODE",
            "Updated Name"
        );

        // Act
        var updated = await _service.UpdateQualificationAsync(updateDto);

        // Assert
        Assert.Equal("UPDATED_CODE", updated.Code);
        Assert.Equal("Updated Name", updated.Name);
        
        var retrieved = await _repository.GetByIdAsync(created.Id);
        Assert.NotNull(retrieved);
        Assert.Equal("UPDATED_CODE", retrieved.Code);
        Assert.Equal("Updated Name", retrieved.Name);
    }

    [Fact]
    public async Task UpdateQualification_NonExistentId_ThrowsNotFoundException()
    {
        var dto = new UpdateQualificationDto(Guid.NewGuid(), "CODE", "Name");
        
        await Assert.ThrowsAsync<QualificationNotFoundException>(
            async () => await _service.UpdateQualificationAsync(dto)
        );
    }

    [Fact]
    public async Task UpdateQualification_DuplicateCode_ThrowsException()
    {
        // Arrange - Create two qualifications
        var qual1 = await _service.CreateQualificationAsync(new CreateQualificationDto("CODE1", "Name1"));
        var qual2 = await _service.CreateQualificationAsync(new CreateQualificationDto("CODE2", "Name2"));

        // Try to update qual2 to use CODE1
        var updateDto = new UpdateQualificationDto(
            Guid.Parse(qual2.Id.AsString()),
            "CODE1", // Duplicate code
            "Updated Name"
        );

        // Act & Assert
        await Assert.ThrowsAsync<QualificationAlreadyExistsException>(
            async () => await _service.UpdateQualificationAsync(updateDto)
        );
    }

    [Fact]
    public async Task UpdateQualification_SameCode_Succeeds()
    {
        // Arrange
        var created = await _service.CreateQualificationAsync(new CreateQualificationDto("SAME", "Original"));

        var updateDto = new UpdateQualificationDto(
            Guid.Parse(created.Id.AsString()),
            "SAME", // Same code, just updating name
            "Updated Name"
        );

        // Act
        var updated = await _service.UpdateQualificationAsync(updateDto);

        // Assert
        Assert.Equal("SAME", updated.Code);
        Assert.Equal("Updated Name", updated.Name);
    }

    [Fact]
    public async Task SearchQualifications_ByCode_ReturnsMatching()
    {
        // Arrange
        await _service.CreateQualificationAsync(new CreateQualificationDto("CRANE_A", "Crane Type A"));
        await _service.CreateQualificationAsync(new CreateQualificationDto("CRANE_B", "Crane Type B"));
        await _service.CreateQualificationAsync(new CreateQualificationDto("FORKLIFT", "Forklift"));

        // Act
        var results = await _service.SearchQualificationsAsync("CRANE", null);

        // Assert
        Assert.True(results.Count >= 2);
        Assert.All(results, q => Assert.Contains("CRANE", q.Code));
    }

    [Fact]
    public async Task SearchQualifications_ByName_ReturnsMatching()
    {
        // Arrange
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE1", "Heavy Equipment Operator"));
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE2", "Light Equipment Operator"));
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE3", "Safety Inspector"));

        // Act
        var results = await _service.SearchQualificationsAsync(null, "Equipment");

        // Assert
        Assert.True(results.Count >= 2);
        Assert.All(results, q => Assert.Contains("Equipment", q.Name));
    }

    [Fact]
    public async Task SearchQualifications_NoMatch_ReturnsEmpty()
    {
        // Arrange
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE1", "Name1"));

        // Act
        var results = await _service.SearchQualificationsAsync("NONEXISTENT", null);

        // Assert
        Assert.Empty(results);
    }

    [Fact]
    public async Task ValidateQualificationCodesExist_AllExist_Succeeds()
    {
        // Arrange
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE1", "Name1"));
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE2", "Name2"));

        // Act & Assert - Should not throw
        await _service.ValidateQualificationCodesExistAsync(new[] { "CODE1", "CODE2" });
    }

    [Fact]
    public async Task ValidateQualificationCodesExist_OneDoesNotExist_ThrowsArgumentException()
    {
        // Arrange
        await _service.CreateQualificationAsync(new CreateQualificationDto("CODE1", "Name1"));

        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(
            async () => await _service.ValidateQualificationCodesExistAsync(new[] { "CODE1", "NONEXISTENT" })
        );
    }

    [Fact]
    public async Task ValidateQualificationCodesExist_EmptyCode_ThrowsArgumentException()
    {
        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(
            async () => await _service.ValidateQualificationCodesExistAsync(new[] { "" })
        );
    }

    [Fact]
    public async Task ValidateQualificationCodesExist_NullList_DoesNotThrow()
    {
        // Act & Assert - Should not throw
        await _service.ValidateQualificationCodesExistAsync(null!);
    }
}
