using Domain.Auth;
using Xunit;

namespace Domain.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe RefreshToken
/// Black-box functional tests with SUT = Class (RefreshToken entity)
/// </summary>

[Trait("SUT", "Classe")]
public class RefreshTokenTests
{
    [Fact]
    public void Constructor_ValidData_CreatesRefreshToken()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-refresh-token-123";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        // Act
        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Assert
        Assert.Equal(id, refreshToken.Id);
        Assert.Equal(userId, refreshToken.UserId);
        Assert.Equal(token, refreshToken.Token);
        Assert.Equal(expiresAt, refreshToken.ExpiresAt);
        Assert.False(refreshToken.IsRevoked);
        Assert.Null(refreshToken.RevokedAt);
    }

    [Fact]
    public void Constructor_NullId_ThrowsArgumentNullException()
    {
        // Arrange
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new RefreshToken(null!, userId, token, expiresAt));
    }

    [Fact]
    public void Constructor_NullUserId_ThrowsArgumentNullException()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new RefreshToken(id, null!, token, expiresAt));
    }

    [Fact]
    public void Constructor_NullToken_ThrowsArgumentNullException()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var expiresAt = DateTime.UtcNow.AddDays(30);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new RefreshToken(id, userId, null!, expiresAt));
    }

    [Fact]
    public void IsExpired_FutureExpirationDate_ReturnsFalse()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        var isExpired = refreshToken.IsExpired();

        // Assert
        Assert.False(isExpired);
    }

    [Fact]
    public void IsExpired_PastExpirationDate_ReturnsTrue()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(-1);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        var isExpired = refreshToken.IsExpired();

        // Assert
        Assert.True(isExpired);
    }

    [Fact]
    public void IsExpired_ExactExpirationTime_ReturnsTrue()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow;

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        Thread.Sleep(10); // Ensure we're past expiration
        var isExpired = refreshToken.IsExpired();

        // Assert
        Assert.True(isExpired);
    }

    [Fact]
    public void IsValid_NotRevokedAndNotExpired_ReturnsTrue()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        var isValid = refreshToken.IsValid();

        // Assert
        Assert.True(isValid);
    }

    [Fact]
    public void IsValid_RevokedToken_ReturnsFalse()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);
        refreshToken.Revoke();

        // Act
        var isValid = refreshToken.IsValid();

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void IsValid_ExpiredToken_ReturnsFalse()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(-1);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        var isValid = refreshToken.IsValid();

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void IsValid_RevokedAndExpired_ReturnsFalse()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(-1);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);
        refreshToken.Revoke();

        // Act
        var isValid = refreshToken.IsValid();

        // Assert
        Assert.False(isValid);
    }

    [Fact]
    public void Revoke_SetsIsRevokedToTrue()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        refreshToken.Revoke();

        // Assert
        Assert.True(refreshToken.IsRevoked);
        Assert.NotNull(refreshToken.RevokedAt);
    }

    [Fact]
    public void Revoke_SetsRevokedAtTimestamp()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var before = DateTime.UtcNow;
        var refreshToken = new RefreshToken(id, userId, token, expiresAt);

        // Act
        refreshToken.Revoke();
        var after = DateTime.UtcNow;

        // Assert
        Assert.NotNull(refreshToken.RevokedAt);
        Assert.True(refreshToken.RevokedAt >= before);
        Assert.True(refreshToken.RevokedAt <= after);
    }

    [Fact]
    public void Revoke_AlreadyRevoked_UpdatesTimestamp()
    {
        // Arrange
        var id = RefreshTokenId.Create();
        var userId = new UserId(Guid.NewGuid());
        var token = "test-token";
        var expiresAt = DateTime.UtcNow.AddDays(30);

        var refreshToken = new RefreshToken(id, userId, token, expiresAt);
        refreshToken.Revoke();
        var firstRevokedAt = refreshToken.RevokedAt;

        // Act
        Thread.Sleep(10);
        refreshToken.Revoke();

        // Assert
        Assert.True(refreshToken.IsRevoked);
        Assert.NotEqual(firstRevokedAt, refreshToken.RevokedAt);
    }
}
