using Application.Staff;
using Application.Staff.Dtos;
using Domain.Staff;
using Domain.Shared;
using Infrastructure;
using Infrastructure.Staff;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.Staff;

public class StaffMemberIntegrationLifecycleTests : IAsyncLifetime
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

        // Seed some qualifications so registration with qualifications succeeds
        var quals = new[] {
            new Qualification("CRANE_OPERATOR", "Crane Operator Certification"),
            new Qualification("FORKLIFT_DRIVER", "Forklift Driver License")
        };
        foreach (var q in quals)
            await _qualificationRepository.AddAsync(q);
        await _unitOfWork.CommitAsync();
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task CreateUpdateSearch_CompleteLifecycle_Works()
    {
        // Create via DTO overload (validates qualifications)
        var dto = new CreateStaffMemberDto(
            "SM-INT-LC-001",
            "Lifecycle User",
            "lc.user@example.com",
            "+351700000000",
            new List<string> { "CRANE_OPERATOR" },
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        var created = await _service.RegisterStaffMemberAsync(dto);
        Assert.NotNull(created);
        Assert.Equal(dto.ShortName, created.ShortName);

        // Update using typed overload
        var id = new StaffMemberId(created.Id);
        var updateResult = await _service.UpdateStaffMemberAsync(
            id,
            "Lifecycle User Updated",
            new Email("lc.updated@example.com"),
            new Phone("+351711111111"),
            new List<string> { "FORKLIFT_DRIVER" },
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Tuesday }, new TimeSpan(9, 0, 0), new TimeSpan(18, 0, 0))
        );

        Assert.NotNull(updateResult);
        Assert.Equal("Lifecycle User Updated", updateResult.ShortName);

        // Retrieve by id
        var retrieved = await _service.GetStaffMemberByIdAsync(id);
        Assert.NotNull(retrieved);
        Assert.Equal(updateResult.ShortName, retrieved.ShortName);

        // Search by name
        var list = await _service.SearchStaffMembersAsync(new StaffMemberFilter { Name = "Lifecycle" });
        Assert.NotNull(list);
        Assert.Contains(list, s => s.ShortName != null && s.ShortName.Contains("Lifecycle"));
    }
}
