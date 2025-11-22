using Domain.Auth;
using Xunit;

namespace Domain.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe User
/// Black-box functional tests with SUT = Class (User entity)
/// </summary>

[Trait("SUT", "Classe")]
public class UserTests
{
    [Fact]
    public void Constructor_ValidData_CreatesUser()
    {
        // Arrange
        var id = new UserId(Guid.NewGuid());
        var email = "test@example.com";
        var name = "Test User";
        var role = Role.Administrator;

        // Act
        var user = new User(id, email, name, role);

        // Assert
        Assert.Equal(id, user.Id);
        Assert.Equal(email, user.Email);
        Assert.Equal(name, user.Name);
        Assert.Equal(role, user.Role);
        Assert.True(user.IsActive);
        Assert.Null(user.LastLoginAt);
    }

    [Fact]
    public void Constructor_DefaultRole_SetsNoPermission()
    {
        // Arrange
        var id = new UserId(Guid.NewGuid());
        var email = "test@example.com";
        var name = "Test User";

        // Act
        var user = new User(id, email, name);

        // Assert
        Assert.Equal(Role.NoPermission, user.Role);
    }

    [Fact]
    public void Constructor_NullId_ThrowsArgumentNullException()
    {
        // Arrange
        var email = "test@example.com";
        var name = "Test User";

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            new User(null!, email, name));
    }

    [Fact]
    public void Constructor_NullEmail_ThrowsArgumentNullException()
    {
        // Arrange
        var id = new UserId(Guid.NewGuid());
        var name = "Test User";

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            new User(id, null!, name));
    }

    [Fact]
    public void Constructor_NullName_ThrowsArgumentNullException()
    {
        // Arrange
        var id = new UserId(Guid.NewGuid());
        var email = "test@example.com";

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            new User(id, email, null!));
    }

    [Fact]
    public void Constructor_WithIsActive_SetsActiveState()
    {
        // Arrange
        var id = new UserId(Guid.NewGuid());
        var email = "test@example.com";
        var name = "Test User";
        var role = Role.Administrator;

        // Act
        var activeUser = new User(id, email, name, role, isActive: true);
        var inactiveUser = new User(id, email, name, role, isActive: false);

        // Assert
        Assert.True(activeUser.IsActive);
        Assert.False(inactiveUser.IsActive);
    }

    [Fact]
    public void UpdateRole_ChangesRole()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User", 
            Role.NoPermission);
        var newRole = Role.Administrator;
        var beforeUpdate = user.UpdatedAt;

        // Act
        Thread.Sleep(10); // Ensure timestamp changes
        user.UpdateRole(newRole);

        // Assert
        Assert.Equal(newRole, user.Role);
        Assert.True(user.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void UpdateProfile_ValidData_UpdatesNameAndEmail()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "old@example.com", 
            "Old Name");
        var newEmail = "new@example.com";
        var newName = "New Name";
        var beforeUpdate = user.UpdatedAt;

        // Act
        Thread.Sleep(10);
        user.UpdateProfile(newName, newEmail);

        // Assert
        Assert.Equal(newEmail, user.Email);
        Assert.Equal(newName, user.Name);
        Assert.True(user.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void UpdateProfile_NullName_ThrowsArgumentNullException()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            user.UpdateProfile(null!, "new@example.com"));
    }

    [Fact]
    public void UpdateProfile_NullEmail_ThrowsArgumentNullException()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() => 
            user.UpdateProfile("New Name", null!));
    }

    [Fact]
    public void RecordLogin_UpdatesLastLoginAt()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");
        var beforeLogin = DateTime.UtcNow;

        // Act
        user.RecordLogin();

        // Assert
        Assert.NotNull(user.LastLoginAt);
        Assert.True(user.LastLoginAt >= beforeLogin);
        Assert.True(user.LastLoginAt <= DateTime.UtcNow);
    }

    [Fact]
    public void RecordLogin_UpdatesTimestamp()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");
        var beforeUpdate = user.UpdatedAt;

        // Act
        Thread.Sleep(10);
        user.RecordLogin();

        // Assert
        Assert.True(user.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void Deactivate_SetsIsActiveToFalse()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");
        var beforeUpdate = user.UpdatedAt;

        // Act
        Thread.Sleep(10);
        user.Deactivate();

        // Assert
        Assert.False(user.IsActive);
        Assert.True(user.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void Reactivate_SetsIsActiveToTrue()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User",
            Role.NoPermission,
            isActive: false);
        var beforeUpdate = user.UpdatedAt;

        // Act
        Thread.Sleep(10);
        user.Reactivate();

        // Assert
        Assert.True(user.IsActive);
        Assert.True(user.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void Deactivate_Then_Reactivate_TogglesState()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()), 
            "test@example.com", 
            "Test User");

        // Act
        user.Deactivate();
        var afterDeactivate = user.IsActive;
        
        user.Reactivate();
        var afterReactivate = user.IsActive;

        // Assert
        Assert.False(afterDeactivate);
        Assert.True(afterReactivate);
    }
}
