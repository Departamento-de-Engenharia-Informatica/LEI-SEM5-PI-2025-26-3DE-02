using Application.Staff;
using Domain.Shared;
using Domain.Staff;
using Infrastructure;
using Infrastructure.Staff;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Domain.Common;

namespace Application.Tests.Staff;

public class StaffMemberIntegrationNegativeTests : IAsyncLifetime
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

        // Do not seed any qualifications here to allow invalid-qualification test
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task RegisterStaffMember_DuplicateId_ThrowsConflict()
    {
        var id = new StaffMemberId("SM-INT-001");

        // First registration should succeed
        var first = await _service.RegisterStaffMemberAsync(
            id,
            "Dup User",
            new Email("dup@example.com"),
            new Phone("+351900000000"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        Assert.NotNull(first);

        // Second registration with same id should throw ConflictHttpException
        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterStaffMemberAsync(
                id,
                "Dup User 2",
                new Email("dup2@example.com"),
                new Phone("+351911111111"),
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
            )
        );
    }

    [Fact]
    public async Task RegisterStaffMember_InvalidQualification_ThrowsArgumentException()
    {
        // Use DTO overload which performs qualification validation via QualificationService
        var dto = new Application.Staff.Dtos.CreateStaffMemberDto(
            "SM-INT-002",
            "Bad Qual",
            "badqual@example.com",
            "+351922222222",
            new List<string> { "NON_EXISTENT_CODE" },
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        var ex = await Assert.ThrowsAsync<ArgumentException>(async () =>
            await _service.RegisterStaffMemberAsync(dto)
        );

        Assert.Contains("Qualification code not found", ex.Message);
    }

    [Fact]
    public async Task UpdateStaffMember_NotFound_ThrowsNotFound()
    {
        // Update an id that was never created
        var id = new StaffMemberId("SM-INT-NF-999");

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.UpdateStaffMemberAsync(
                id,
                "No One",
                new Email("noone@example.com"),
                new Phone("+351933333333"),
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
            )
        );
    }
}
