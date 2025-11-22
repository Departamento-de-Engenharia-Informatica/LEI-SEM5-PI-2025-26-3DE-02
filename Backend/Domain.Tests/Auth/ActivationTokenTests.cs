using Domain.Auth;
using Xunit;

namespace Domain.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe ActivationToken
/// Black-box functional tests with SUT = Class (ActivationToken entity)
/// </summary>

[Trait("SUT", "Classe")]
public class ActivationTokenTests
{
    [Fact]
    public void Constructor_ValidData_CreatesActivationToken()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);

        Assert.Equal(id, activationToken.Id);
        Assert.Equal(userId, activationToken.UserId);
        Assert.Equal(token, activationToken.Token);
        Assert.Equal(expiresAt, activationToken.ExpiresAt);
        Assert.False(activationToken.IsUsed);
        Assert.Null(activationToken.UsedAt);
    }

    [Fact]
    public void Constructor_NullId_ThrowsArgumentNullException()
    {
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        Assert.Throws<ArgumentNullException>(() =>
            new ActivationToken(null!, userId, token, expiresAt));
    }

    [Fact]
    public void Constructor_NullUserId_ThrowsArgumentNullException()
    {
        var id = ActivationTokenId.Create();
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        Assert.Throws<ArgumentNullException>(() =>
            new ActivationToken(id, null!, token, expiresAt));
    }

    [Fact]
    public void Constructor_NullToken_ThrowsArgumentNullException()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var expiresAt = DateTime.UtcNow.AddHours(24);

        Assert.Throws<ArgumentNullException>(() =>
            new ActivationToken(id, userId, null!, expiresAt));
    }

    [Fact]
    public void IsExpired_FutureExpirationDate_ReturnsFalse()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);

        Assert.False(activationToken.IsExpired());
    }

    [Fact]
    public void IsExpired_PastExpirationDate_ReturnsTrue()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(-1);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);

        Assert.True(activationToken.IsExpired());
    }

    [Fact]
    public void IsValid_UnusedAndNotExpired_ReturnsTrue()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);

        Assert.True(activationToken.IsValid());
    }

    [Fact]
    public void IsValid_UsedToken_ReturnsFalse()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);
        activationToken.MarkAsUsed();

        Assert.False(activationToken.IsValid());
    }

    [Fact]
    public void IsValid_ExpiredToken_ReturnsFalse()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(-1);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);

        Assert.False(activationToken.IsValid());
    }

    [Fact]
    public void MarkAsUsed_SetsIsUsedToTrue()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var activationToken = new ActivationToken(id, userId, token, expiresAt);
        activationToken.MarkAsUsed();

        Assert.True(activationToken.IsUsed);
        Assert.NotNull(activationToken.UsedAt);
    }

    [Fact]
    public void MarkAsUsed_SetsUsedAtTimestamp()
    {
        var id = ActivationTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token-123";
        var expiresAt = DateTime.UtcNow.AddHours(24);

        var before = DateTime.UtcNow;
        var activationToken = new ActivationToken(id, userId, token, expiresAt);
        activationToken.MarkAsUsed();
        var after = DateTime.UtcNow;

        Assert.NotNull(activationToken.UsedAt);
        Assert.True(activationToken.UsedAt >= before);
        Assert.True(activationToken.UsedAt <= after);
    }
}
