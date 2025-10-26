using Domain.Common;
using Domain.Shared;
using Domain.Staff;
using Xunit;

namespace Domain.Tests.Staff;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe StaffMember
/// Black-box functional tests focusing on the StaffMember aggregate class behavior
/// </summary>
public class StaffMemberClassTests
{
    #region Constructor Tests
    /// <summary>
    /// Verifica que o construtor cria um StaffMember válido quando os parâmetros são válidos.
    /// Ensures the aggregate is initialized with correct defaults and collections.
    /// </summary>
    [Fact]
    public void Constructor_WithValidParameters_CreatesStaffMember()
    {
        // Arrange
        var id = new StaffMemberId("SM001");
        var shortName = "John Doe";
        var email = new Email("john.doe@port.com");
        var phone = new Phone("+351912345678");
        var qualifications = new List<string> { "QUAL001", "QUAL002" };
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Monday, DayOfWeek.Tuesday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act
        var staffMember = new StaffMember(id, shortName, email, phone, qualifications, operationalWindow);

    // Assert
    Assert.NotNull(staffMember);
    Assert.Equal(id, staffMember.Id);
    Assert.Equal(shortName, staffMember.ShortName);
    Assert.Equal(email, staffMember.Email);
    Assert.Equal(phone, staffMember.Phone);
    Assert.Equal(2, staffMember.Qualifications?.Count);
    Assert.Equal(StaffStatus.AVAILABLE, staffMember.Status);
    Assert.NotNull(staffMember.StatusChangeHistory);
    Assert.Single(staffMember.StatusChangeHistory);
    }

    /// <summary>
    /// Verifica que é possível construir um StaffMember passando um id como string.
    /// </summary>
    [Fact]
    public void Constructor_WithStringId_CreatesStaffMember()
    {
        // Arrange
        var id = "SM002";
        var shortName = "Jane Smith";
        var email = new Email("jane.smith@port.com");
        var phone = new Phone("+351923456789");
        var qualifications = new List<string>();
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Wednesday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(16, 0, 0)
        );

        // Act
        var staffMember = new StaffMember(id, shortName, email, phone, qualifications, operationalWindow);

    // Assert
    Assert.NotNull(staffMember);
    Assert.Equal(id, staffMember.Id.Value);
    Assert.Empty(staffMember.Qualifications!);
    }

    /// <summary>
    /// Verifica que passar um id nulo ao construtor provoca ArgumentNullException.
    /// </summary>
    [Fact]
    public void Constructor_WithNullId_ThrowsArgumentNullException()
    {
        // Arrange
        StaffMemberId? id = null;
        var shortName = "Test User";
        var email = new Email("test@port.com");
        var phone = new Phone("+351934567890");
        var qualifications = new List<string>();
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new StaffMember(id!, shortName, email, phone, qualifications, operationalWindow));
    }

    /// <summary>
    /// Testa validação do shortName no construtor, espera ArgumentException para valores inválidos.
    /// </summary>
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_WithInvalidShortName_ThrowsArgumentException(string? invalidShortName)
    {
        // Arrange
        var id = new StaffMemberId("SM003");
        var email = new Email("test@port.com");
        var phone = new Phone("+351945678901");
        var qualifications = new List<string>();
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act & Assert
        Assert.Throws<ArgumentException>(() =>
            new StaffMember(id, invalidShortName!, email, phone, qualifications, operationalWindow));
    }

    /// <summary>
    /// Verifica que passar email nulo ao construtor lança ArgumentNullException.
    /// </summary>
    [Fact]
    public void Constructor_WithNullEmail_ThrowsArgumentNullException()
    {
        // Arrange
        var id = new StaffMemberId("SM004");
        var shortName = "Test User";
        Email? email = null;
        var phone = new Phone("+351956789012");
        var qualifications = new List<string>();
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new StaffMember(id, shortName, email!, phone, qualifications, operationalWindow));
    }

    /// <summary>
    /// Verifica que passar null para qualifications resulta numa lista vazia no agregado.
    /// </summary>
    [Fact]
    public void Constructor_WithNullQualifications_CreatesEmptyList()
    {
        // Arrange
        var id = new StaffMemberId("SM005");
        var shortName = "Test User";
        var email = new Email("test@port.com");
        var phone = new Phone("+351967890123");
        List<string>? qualifications = null;
        var operationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act
        var staffMember = new StaffMember(id, shortName, email, phone, qualifications!, operationalWindow);

        // Assert
    Assert.NotNull(staffMember.Qualifications);
    Assert.Empty(staffMember.Qualifications!);
    }

    #endregion

    #region Update Tests

    /// <summary>
    /// Testa o método Update do agregado com parâmetros válidos e valida campos e timestamps.
    /// </summary>
    [Fact]
    public void Update_WithValidParameters_UpdatesStaffMember()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        var newShortName = "Updated Name";
        var newEmail = new Email("updated@port.com");
        var newPhone = new Phone("+351978901234");
        var newQualifications = new List<string> { "QUAL003", "QUAL004", "QUAL005" };
        var newOperationalWindow = new OperationalWindow(
            new List<DayOfWeek> { DayOfWeek.Friday },
            new TimeSpan(10, 0, 0),
            new TimeSpan(18, 0, 0)
        );
        var originalCreatedAt = staffMember.CreatedAt;

        // Act
        staffMember.Update(newShortName, newEmail, newPhone, newQualifications, newOperationalWindow);

        // Assert
        Assert.Equal(newShortName, staffMember.ShortName);
        Assert.Equal(newEmail, staffMember.Email);
        Assert.Equal(newPhone, staffMember.Phone);
        Assert.Equal(3, staffMember.Qualifications?.Count);
    Assert.Contains("QUAL003", staffMember.Qualifications!);
        Assert.Equal(originalCreatedAt, staffMember.CreatedAt);
        Assert.True(staffMember.UpdatedAt > originalCreatedAt);
    }

    /// <summary>
    /// Verifica que a atualização das qualifications do agregado não referencia a lista original.
    /// </summary>
    [Fact]
    public void Update_ModifiesQualifications_DoesNotAffectOriginalList()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        var qualifications = new List<string> { "QUAL001" };
        
        // Act
        staffMember.Update("Name", new Email("test@port.com"), new Phone("+351989012345"),
            qualifications, staffMember.OperationalWindow!);
        qualifications.Add("QUAL002"); // Modify original list

        // Assert
    Assert.Single(staffMember.Qualifications!); // Should not be affected
    Assert.DoesNotContain("QUAL002", staffMember.Qualifications!);
    }

    #endregion

    #region Deactivate/Reactivate Tests

    /// <summary>
    /// Verifica que desativar um StaffMember altera o estado para INACTIVE e cria histórico.
    /// </summary>
    [Fact]
    public void Deactivate_WhenActive_ChangesStatusToInactive()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        Assert.Equal(StaffStatus.AVAILABLE, staffMember.Status);
        var originalHistoryCount = staffMember.StatusChangeHistory?.Count ?? 0;

        // Act
        staffMember.Deactivate();

        // Assert
        Assert.Equal(StaffStatus.INACTIVE, staffMember.Status);
        Assert.Equal(originalHistoryCount + 1, staffMember.StatusChangeHistory?.Count);
    }

    /// <summary>
    /// Verifica que desativar um StaffMember já inativo não adiciona uma nova entrada no histórico.
    /// </summary>
    [Fact]
    public void Deactivate_WhenAlreadyInactive_DoesNotAddHistoryEntry()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        staffMember.Deactivate();
        var historyCountAfterFirstDeactivate = staffMember.StatusChangeHistory?.Count ?? 0;

        // Act
        staffMember.Deactivate(); // Deactivate again

        // Assert
        Assert.Equal(StaffStatus.INACTIVE, staffMember.Status);
        Assert.Equal(historyCountAfterFirstDeactivate, staffMember.StatusChangeHistory?.Count);
    }

    /// <summary>
    /// Verifica que reativar um StaffMember inativo restaura o estado AVAILABLE e regista histórico.
    /// </summary>
    [Fact]
    public void Reactivate_WhenInactive_ChangesStatusToAvailable()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        staffMember.Deactivate();
        Assert.Equal(StaffStatus.INACTIVE, staffMember.Status);
        var historyCountBeforeReactivate = staffMember.StatusChangeHistory?.Count ?? 0;

        // Act
        staffMember.Reactivate();

        // Assert
        Assert.Equal(StaffStatus.AVAILABLE, staffMember.Status);
        Assert.Equal(historyCountBeforeReactivate + 1, staffMember.StatusChangeHistory?.Count);
    }

    /// <summary>
    /// Verifica que reativar um StaffMember já ativo não altera o histórico.
    /// </summary>
    [Fact]
    public void Reactivate_WhenAlreadyActive_DoesNotAddHistoryEntry()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        var originalHistoryCount = staffMember.StatusChangeHistory?.Count ?? 0;

        // Act
        staffMember.Reactivate(); // Already active

        // Assert
        Assert.Equal(StaffStatus.AVAILABLE, staffMember.Status);
        Assert.Equal(originalHistoryCount, staffMember.StatusChangeHistory?.Count);
    }

    /// <summary>
    /// Testa a sequência de desativar/reactivar/desativar e valida a ordem e estados no histórico.
    /// </summary>
    [Fact]
    public void DeactivateAndReactivate_CreatesProperHistorySequence()
    {
        // Arrange
        var staffMember = CreateValidStaffMember();
        
        // Act
        staffMember.Deactivate();
        staffMember.Reactivate();
        staffMember.Deactivate();

        // Assert
        Assert.Equal(StaffStatus.INACTIVE, staffMember.Status);
        Assert.Equal(4, staffMember.StatusChangeHistory?.Count); // Initial + 3 changes
        Assert.Equal(StaffStatus.AVAILABLE, staffMember.StatusChangeHistory?[0].Status);
        Assert.Equal(StaffStatus.INACTIVE, staffMember.StatusChangeHistory?[1].Status);
        Assert.Equal(StaffStatus.AVAILABLE, staffMember.StatusChangeHistory?[2].Status);
        Assert.Equal(StaffStatus.INACTIVE, staffMember.StatusChangeHistory?[3].Status);
    }

    #endregion

    #region Helper Methods

    /// <summary>
    /// Cria um StaffMember válido reutilizável para os testes.
    /// </summary>
    private static StaffMember CreateValidStaffMember()
    {
        return new StaffMember(
            new StaffMemberId("SM_TEST"),
            "Test User",
            new Email("test@port.com"),
            new Phone("+351901234567"),
            new List<string> { "QUAL001" },
            new OperationalWindow(
                new List<DayOfWeek> { DayOfWeek.Monday, DayOfWeek.Tuesday },
                new TimeSpan(9, 0, 0),
                new TimeSpan(17, 0, 0)
            )
        );
    }

    #endregion
}
