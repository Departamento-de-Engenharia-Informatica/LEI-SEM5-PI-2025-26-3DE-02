using Application.Staff;
using Application.Staff.Dtos;
using Domain.Shared;
using Domain.Staff;
using Domain.Common;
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

    /// <summary>
    /// Inicializa o contexto e serviços em memória antes dos testes.
    /// Creates the in-memory DB, repositories and application services used by tests.
    /// </summary>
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

    /// <summary>
    /// Liberta os recursos e apaga a base de dados em memória após os testes.
    /// Disposes the DB context and deletes the in-memory database.
    /// </summary>
    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    /// <summary>
    /// Liberta os recursos e apaga a base de dados em memória após os testes.
    /// Disposes the DB context and deletes the in-memory database.
    /// </summary>

    /// <summary>
    /// Testa o fluxo completo de registo de um StaffMember através do serviço de aplicação
    /// e verifica persitência na base de dados em memória.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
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

    /// <summary>
    /// Testa o fluxo de atualização de um StaffMember e valida que as alterações são persistidas.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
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

    /// <summary>
    /// Testa a desativação de um StaffMember pelo serviço de aplicação e valida alteração de estado.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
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

    [Fact]
    public async Task RegisterStaffMember_DuplicateId_ThrowsConflict_ViaDto()
    {
        var dto = new CreateStaffMemberDto(
            "SM-APP-EXTRA-001",
            "Dup DTO",
            "dupdto@example.com",
            "+351900000001",
            new List<string> { "CRANE_OPERATOR" },
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // First registration via DTO should succeed
        var first = await _service.RegisterStaffMemberAsync(dto);
        Assert.NotNull(first);

        // Second registration with same dto.Id should throw ConflictHttpException
        await Assert.ThrowsAsync<Domain.Common.ConflictHttpException>(async () =>
            await _service.RegisterStaffMemberAsync(dto)
        );
    }

    /// <summary>
    /// Insere qualificações de teste na base de dados em memória para serem validadas
    /// pelo QualificationService durante os testes de aplicação.
    /// </summary>
    /// <returns>Task representando a operação assíncrona de seed.</returns>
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
