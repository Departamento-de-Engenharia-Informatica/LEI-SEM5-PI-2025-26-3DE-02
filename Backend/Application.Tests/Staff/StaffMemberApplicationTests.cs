using Application.Staff;
using Application.Staff.Dtos;
using Domain.Shared;
using Domain.Staff;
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
public class StaffMemberApplicationTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IStaffMemberRepository _repository = null!;
    private IQualificationRepository _qualificationRepository = null!;
    private IUnitOfWork _unitOfWork = null!;
    private QualificationService _qualificationService = null!;
    private StaffMemberService _service = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _repository = new StaffMemberRepository(_context);
        _qualificationRepository = new QualificationRepository(_context);
        _unitOfWork = new UnitOfWork(_context);
        _qualificationService = new QualificationService(_qualificationRepository, _unitOfWork);
        _service = new StaffMemberService(_repository, _unitOfWork, _qualificationService);

        // Seed qualifications
        await SeedQualifications();
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task RegisterStaffMember_CompleteFlow_PersistsToDatabase()
    {
        // Arrange
        var id = new StaffMemberId("SM-APP-001");
        
        // Act
        var result = await _service.RegisterStaffMemberAsync(
            id,
            "John Doe",
            new Email("john.doe@example.com"),
            new Phone("+351234567890"),
            new List<string> { "CRANE_OPERATOR" },
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Monday }, new TimeSpan(8, 0, 0), new TimeSpan(17, 0, 0))
        );

        // Assert
        var retrieved = await _repository.FindByIdAsync(id);
        Assert.NotNull(retrieved);
        Assert.Equal("John Doe", retrieved.ShortName);
        Assert.Equal(StaffStatus.AVAILABLE, retrieved.Status);
    }

    [Fact]
    public async Task UpdateStaffMember_CompleteFlow_PersistsChanges()
    {
        // Arrange - Create staff member
        var id = new StaffMemberId("SM-APP-002");
        await _service.RegisterStaffMemberAsync(
            id,
            "Jane Smith",
            new Email("jane@example.com"),
            new Phone("+351987654321"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Monday }, new TimeSpan(8, 0, 0), new TimeSpan(17, 0, 0))
        );

        // Act - Update
        await _service.UpdateStaffMemberAsync(
            id,
            "Jane Smith Updated",
            new Email("jane.updated@example.com"),
            new Phone("+351999999999"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Tuesday }, new TimeSpan(9, 0, 0), new TimeSpan(18, 0, 0))
        );

        // Assert
        var retrieved = await _repository.FindByIdAsync(id);
        Assert.NotNull(retrieved);
        Assert.Equal("Jane Smith Updated", retrieved.ShortName);
    }

    [Fact]
    public async Task DeactivateStaffMember_CompleteFlow_ChangesStatus()
    {
        // Arrange
        var id = new StaffMemberId("SM-APP-003");
        await _service.RegisterStaffMemberAsync(
            id,
            "Bob Johnson",
            new Email("bob@example.com"),
            new Phone("+351111111111"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Friday }, new TimeSpan(8, 0, 0), new TimeSpan(17, 0, 0))
        );

        // Act
        await _service.DeactivateStaffMemberAsync(id);

        // Assert
        var retrieved = await _repository.FindByIdAsync(id);
        Assert.NotNull(retrieved);
        Assert.Equal(StaffStatus.INACTIVE, retrieved.Status);
    }

    private async Task SeedQualifications()
    {
        var qualifications = new[]
        {
            new Qualification("CRANE_OPERATOR", "Crane Operator Certification"),
            new Qualification("FORKLIFT_DRIVER", "Forklift Driver License")
        };

        foreach (var qualification in qualifications)
        {
            await _qualificationRepository.AddAsync(qualification);
        }
        await _unitOfWork.CommitAsync();
    }
}
