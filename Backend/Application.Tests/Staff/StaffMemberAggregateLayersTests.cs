using Application.Staff;
using Application.Staff.Dtos;
using Domain.Shared;
using Domain.Staff;
using Moq;
using Xunit;

namespace Application.Tests.Staff;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = agregado e 2 ou + camadas
/// Black-box functional tests with SUT = Aggregate + Service + Repository layers
/// Uses Moq to mock dependencies and test layer interactions
/// </summary>
public class StaffMemberAggregateLayersTests
{
    private readonly Mock<IStaffMemberRepository> _mockRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly Mock<IQualificationRepository> _mockQualificationRepo;
    private readonly QualificationService _qualificationService;
    private readonly StaffMemberService _service;

    public StaffMemberAggregateLayersTests()
    {
        _mockRepository = new Mock<IStaffMemberRepository>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _mockQualificationRepo = new Mock<IQualificationRepository>();
        
        // Use real QualificationService (cannot mock non-virtual method)
        _qualificationService = new QualificationService(_mockQualificationRepo.Object, _mockUnitOfWork.Object);
        
        // Setup qualification repository to return true for code existence
        _mockQualificationRepo.Setup(r => r.CodeExistsAsync(It.IsAny<string>()))
            .ReturnsAsync(true);
        
        _service = new StaffMemberService(_mockRepository.Object, _mockUnitOfWork.Object, _qualificationService);
    }

    #region Registration Tests

    /// <summary>
    /// Verifica o fluxo de registo no nível de agregado+serviço+repositorio,
    /// assegurando que um novo StaffMember é persistido e a unidade de trabalho comita.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task RegisterStaffMember_ValidData_SavesAndCommits()
    {
        // Arrange
        var dto = new CreateStaffMemberDto(
            "SM-TEST-001",
            "John Doe",
            "john.doe@example.com",
            "+351234567890",
            new List<string> { "CRANE_OPERATOR" },
            new List<DayOfWeek> { DayOfWeek.Monday, DayOfWeek.Tuesday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        _mockRepository.Setup(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()))
            .ReturnsAsync((StaffMember?)null);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        var result = await _service.RegisterStaffMemberAsync(
            new StaffMemberId(dto.Id),
            dto.ShortName,
            new Email(dto.Email),
            new Phone(dto.Phone),
            dto.Qualifications,
            new OperationalWindow(dto.DaysOfWeek, dto.StartHour, dto.EndHour)
        );

        // Assert
        Assert.NotNull(result);
        _mockRepository.Verify(r => r.SaveAsync(It.IsAny<StaffMember>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que a atualização de um StaffMember existente invoca o repositório e o commit.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task UpdateStaffMember_ValidData_UpdatesAndCommits()
    {
        // Arrange
        var existingMember = new StaffMember(
            new StaffMemberId("SM-TEST-002"),
            "Jane Smith",
            new Email("jane@example.com"),
            new Phone("+351987654321"),
            new List<string> { "FORKLIFT_DRIVER" },
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Wednesday }, new TimeSpan(9, 0, 0), new TimeSpan(18, 0, 0))
        );

        _mockRepository.Setup(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()))
            .ReturnsAsync(existingMember);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        var updateDto = new UpdateStaffMemberDto(
            "Jane Smith Updated",
            "jane.updated@example.com",
            "+351999999999",
            new List<string> { "CRANE_OPERATOR" },
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(16, 0, 0)
        );

        // Act
        var result = await _service.UpdateStaffMemberAsync(
            new StaffMemberId("SM-TEST-002"),
            updateDto.ShortName,
            new Email(updateDto.Email),
            new Phone(updateDto.Phone),
            updateDto.Qualifications,
            new OperationalWindow(updateDto.DaysOfWeek, updateDto.StartHour, updateDto.EndHour)
        );

        // Assert
        Assert.NotNull(result);
        _mockRepository.Verify(r => r.UpdateAsync(It.IsAny<StaffMember>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que a atualização de um StaffMember existente invoca o repositório e o commit.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>

    #endregion

    #region Status Change Tests

    /// <summary>
    /// Verifica que desativar um StaffMember altera o estado para INACTIVE e comita a UoW.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task DeactivateStaffMember_ExistingMember_DeactivatesAndCommits()
    {
        // Arrange
        var member = new StaffMember(
            new StaffMemberId("SM-TEST-003"),
            "Bob Johnson",
            new Email("bob@example.com"),
            new Phone("+351111111111"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Friday }, new TimeSpan(8, 0, 0), new TimeSpan(17, 0, 0))
        );

        _mockRepository.Setup(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()))
            .ReturnsAsync(member);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        await _service.DeactivateStaffMemberAsync(new StaffMemberId("SM-TEST-003"));

        // Assert
        Assert.Equal(StaffStatus.INACTIVE, member.Status);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que reativar um StaffMember previamente desativado altera o estado para AVAILABLE.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task ReactivateStaffMember_InactiveMember_ReactivatesAndCommits()
    {
        // Arrange
        var member = new StaffMember(
            new StaffMemberId("SM-TEST-004"),
            "Alice Brown",
            new Email("alice@example.com"),
            new Phone("+351222222222"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Monday }, new TimeSpan(8, 0, 0), new TimeSpan(17, 0, 0))
        );
        member.Deactivate();

        _mockRepository.Setup(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()))
            .ReturnsAsync(member);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        await _service.ReactivateStaffMemberAsync(new StaffMemberId("SM-TEST-004"));

        // Assert
        Assert.Equal(StaffStatus.AVAILABLE, member.Status);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que reativar um StaffMember previamente desativado altera o estado para AVAILABLE.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>

    #endregion

    #region Query Tests

    /// <summary>
    /// Verifica que a consulta por Id devolve a entidade esperada e que o repositório é chamado.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task GetStaffMemberById_ExistingId_ReturnsStaffMember()
    {
        // Arrange
        var member = new StaffMember(
            new StaffMemberId("SM-TEST-005"),
            "Query Test",
            new Email("query@example.com"),
            new Phone("+351333333333"),
            new List<string>(),
            new OperationalWindow(new List<DayOfWeek> { DayOfWeek.Tuesday }, new TimeSpan(9, 0, 0), new TimeSpan(18, 0, 0))
        );

        _mockRepository.Setup(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()))
            .ReturnsAsync(member);

        // Act
        var result = await _service.GetStaffMemberByIdAsync(new StaffMemberId("SM-TEST-005"));

        // Assert
        Assert.NotNull(result);
        Assert.Equal("SM-TEST-005", result.Id);
        _mockRepository.Verify(r => r.FindByIdAsync(It.IsAny<StaffMemberId>()), Times.Once);
    }

    #endregion
}
