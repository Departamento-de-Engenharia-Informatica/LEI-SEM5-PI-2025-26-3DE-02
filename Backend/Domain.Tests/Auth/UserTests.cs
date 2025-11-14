using Domain.Auth;
using Xunit;

namespace Domain.Tests.Auth;

public class UserTests
{
    [Fact]
    public void Constructor_DefaultIsActive_CreatesActiveUser()
    {
        var id = new UserId(Guid.NewGuid());
        var googleId = "google123";
        var email = "test@example.com";
        var name = "Test User";

        var user = new User(id, googleId, email, name);

        Assert.Equal(id, user.Id);
        Assert.Equal(googleId, user.GoogleId);
        Assert.Equal(email, user.Email);
        Assert.Equal(name, user.Name);
        Assert.Equal(Role.NoPermission, user.Role);
        Assert.True(user.IsActive);
    }

    [Fact]
    public void Constructor_WithIsActiveParameter_CreatesUserWithSpecifiedStatus()
    {
        var id = new UserId(Guid.NewGuid());
        var googleId = "google123";
        var email = "test@example.com";
        var name = "Test User";

        var user = new User(id, googleId, email, name, Role.Administrator, false);

        Assert.Equal(id, user.Id);
        Assert.Equal(googleId, user.GoogleId);
        Assert.Equal(email, user.Email);
        Assert.Equal(name, user.Name);
        Assert.Equal(Role.Administrator, user.Role);
        Assert.False(user.IsActive);
    }

    [Fact]
    public void Deactivate_SetsIsActiveToFalse()
    {
        var id = new UserId(Guid.NewGuid());
        var user = new User(id, "google123", "test@example.com", "Test User");

        user.Deactivate();

        Assert.False(user.IsActive);
    }

    [Fact]
    public void Reactivate_SetsIsActiveToTrue()
    {
        var id = new UserId(Guid.NewGuid());
        var user = new User(id, "google123", "test@example.com", "Test User", Role.NoPermission, false);

        user.Reactivate();

        Assert.True(user.IsActive);
    }

    [Fact]
    public void UpdateRole_UpdatesRoleAndTimestamp()
    {
        var id = new UserId(Guid.NewGuid());
        var user = new User(id, "google123", "test@example.com", "Test User");
        var originalUpdateTime = user.UpdatedAt;

        Thread.Sleep(10);
        user.UpdateRole(Role.Administrator);

        Assert.Equal(Role.Administrator, user.Role);
        Assert.True(user.UpdatedAt > originalUpdateTime);
    }

    [Fact]
    public void UpdateProfile_UpdatesNameAndEmail()
    {
        var id = new UserId(Guid.NewGuid());
        var user = new User(id, "google123", "test@example.com", "Test User");

        user.UpdateProfile("New Name", "new@example.com");

        Assert.Equal("New Name", user.Name);
        Assert.Equal("new@example.com", user.Email);
    }

    [Fact]
    public void RecordLogin_UpdatesLastLoginAt()
    {
        var id = new UserId(Guid.NewGuid());
        var user = new User(id, "google123", "test@example.com", "Test User");

        user.RecordLogin();

        Assert.NotNull(user.LastLoginAt);
        Assert.True(user.LastLoginAt <= DateTime.UtcNow);
    }
}
