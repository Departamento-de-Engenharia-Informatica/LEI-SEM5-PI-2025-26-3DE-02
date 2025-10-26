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

    [Fact]
    public async Task RegisterStaffMember_DuplicateEmail_ThrowsConflict()
    {
        var email = new Email("duplicate@example.com");
        var id1 = new StaffMemberId("SM-INT-003");
        var id2 = new StaffMemberId("SM-INT-004");

        // First registration should succeed
        await _service.RegisterStaffMemberAsync(
            id1,
            "First User",
            email,
            new Phone("+351944444444"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        // Second registration with same email should throw ConflictHttpException
        var ex = await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterStaffMemberAsync(
                id2,
                "Second User",
                email,
                new Phone("+351955555555"),
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
            )
        );

        Assert.Contains("Email already in use", ex.Message);
    }

    [Fact]
    public async Task RegisterStaffMember_DuplicatePhone_ThrowsConflict()
    {
        var phone = new Phone("+351966666666");
        var id1 = new StaffMemberId("SM-INT-005");
        var id2 = new StaffMemberId("SM-INT-006");

        // First registration should succeed
        await _service.RegisterStaffMemberAsync(
            id1,
            "First User",
            new Email("phone1@example.com"),
            phone,
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        // Second registration with same phone should throw ConflictHttpException
        var ex = await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterStaffMemberAsync(
                id2,
                "Second User",
                new Email("phone2@example.com"),
                phone,
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
            )
        );

        Assert.Contains("Phone number already in use", ex.Message);
    }

    [Fact]
    public async Task UpdateStaffMember_DuplicateEmail_ThrowsConflict()
    {
        var email1 = new Email("update1@example.com");
        var email2 = new Email("update2@example.com");
        var id1 = new StaffMemberId("SM-INT-007");
        var id2 = new StaffMemberId("SM-INT-008");

        // Create two staff members
        await _service.RegisterStaffMemberAsync(
            id1,
            "User One",
            email1,
            new Phone("+351977777777"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        await _service.RegisterStaffMemberAsync(
            id2,
            "User Two",
            email2,
            new Phone("+351988888888"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        // Try to update second user with first user's email
        var ex = await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.UpdateStaffMemberAsync(
                id2,
                "User Two Updated",
                email1,
                new Phone("+351988888888"),
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Wednesday }, new TimeSpan(9,0,0), new TimeSpan(18,0,0))
            )
        );

        Assert.Contains("Email already in use by another staff member", ex.Message);
    }

    [Fact]
    public async Task UpdateStaffMember_DuplicatePhone_ThrowsConflict()
    {
        var phone1 = new Phone("+351991111111");
        var phone2 = new Phone("+351992222222");
        var id1 = new StaffMemberId("SM-INT-009");
        var id2 = new StaffMemberId("SM-INT-010");

        // Create two staff members
        await _service.RegisterStaffMemberAsync(
            id1,
            "User One",
            new Email("phoneupdate1@example.com"),
            phone1,
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        await _service.RegisterStaffMemberAsync(
            id2,
            "User Two",
            new Email("phoneupdate2@example.com"),
            phone2,
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        // Try to update second user with first user's phone
        var ex = await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.UpdateStaffMemberAsync(
                id2,
                "User Two Updated",
                new Email("phoneupdate2@example.com"),
                phone1,
                new List<string>(),
                new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Wednesday }, new TimeSpan(9,0,0), new TimeSpan(18,0,0))
            )
        );

        Assert.Contains("Phone number already in use by another staff member", ex.Message);
    }

    [Fact]
    public async Task UpdateStaffMember_SameEmailAndPhone_Succeeds()
    {
        var id = new StaffMemberId("SM-INT-011");
        var email = new Email("same@example.com");
        var phone = new Phone("+351993333333");

        // Create staff member
        await _service.RegisterStaffMemberAsync(
            id,
            "User",
            email,
            phone,
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Monday }, new TimeSpan(8,0,0), new TimeSpan(17,0,0))
        );

        // Update with same email and phone (should succeed)
        var updated = await _service.UpdateStaffMemberAsync(
            id,
            "User Updated",
            email,
            phone,
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek>{ DayOfWeek.Tuesday }, new TimeSpan(9,0,0), new TimeSpan(18,0,0))
        );

        Assert.NotNull(updated);
        Assert.Equal("User Updated", updated.ShortName);
    }
}
