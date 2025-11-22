using Domain.Auth;
using Xunit;

namespace Domain.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe UserCredential
/// Black-box functional tests with SUT = Class (UserCredential entity)
/// </summary>

[Trait("SUT", "Classe")]
public class UserCredentialTests
{
    [Fact]
    public void Constructor_OAuth_CreatesCredentialWithExternalId()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;
        var externalId = "google-123456";

        // Act
        var credential = new UserCredential(id, userId, provider, externalId);

        // Assert
        Assert.Equal(id, credential.Id);
        Assert.Equal(userId, credential.UserId);
        Assert.Equal(provider, credential.Provider);
        Assert.Equal(externalId, credential.ExternalId);
        Assert.Null(credential.PasswordHash);
    }

    [Fact]
    public void Constructor_Local_CreatesCredentialWithPasswordHash()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var passwordHash = "hashed-password-123";

        // Act
        var credential = new UserCredential(id, userId, passwordHash);

        // Assert
        Assert.Equal(id, credential.Id);
        Assert.Equal(userId, credential.UserId);
        Assert.Equal(AuthProvider.Local, credential.Provider);
        Assert.Equal(string.Empty, credential.ExternalId);
        Assert.Equal(passwordHash, credential.PasswordHash);
    }

    [Fact]
    public void Constructor_OAuth_NullId_ThrowsArgumentNullException()
    {
        // Arrange
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;
        var externalId = "google-123456";

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new UserCredential(null!, userId, provider, externalId));
    }

    [Fact]
    public void Constructor_OAuth_NullUserId_ThrowsArgumentNullException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var provider = AuthProvider.Google;
        var externalId = "google-123456";

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new UserCredential(id, null!, provider, externalId));
    }

    [Fact]
    public void Constructor_OAuth_NullExternalId_ThrowsArgumentNullException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new UserCredential(id, userId, provider, null!));
    }

    [Fact]
    public void Constructor_Local_NullPasswordHash_ThrowsArgumentNullException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            new UserCredential(id, userId, null!));
    }

    [Fact]
    public void UpdatePasswordHash_LocalProvider_UpdatesPasswordHash()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var oldPasswordHash = "old-hash";
        var newPasswordHash = "new-hash";

        var credential = new UserCredential(id, userId, oldPasswordHash);
        var beforeUpdate = credential.UpdatedAt;

        // Act
        Thread.Sleep(10);
        credential.UpdatePasswordHash(newPasswordHash);

        // Assert
        Assert.Equal(newPasswordHash, credential.PasswordHash);
        Assert.True(credential.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void UpdatePasswordHash_LocalProvider_NullPasswordHash_ThrowsArgumentNullException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var passwordHash = "old-hash";

        var credential = new UserCredential(id, userId, passwordHash);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            credential.UpdatePasswordHash(null!));
    }

    [Fact]
    public void UpdatePasswordHash_OAuthProvider_ThrowsInvalidOperationException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;
        var externalId = "google-123456";

        var credential = new UserCredential(id, userId, provider, externalId);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() =>
            credential.UpdatePasswordHash("some-hash"));
        
        Assert.Contains("Cannot update password for non-local authentication", exception.Message);
    }

    [Fact]
    public void UpdateExternalId_OAuthProvider_UpdatesExternalId()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;
        var oldExternalId = "google-old-123";
        var newExternalId = "google-new-456";

        var credential = new UserCredential(id, userId, provider, oldExternalId);
        var beforeUpdate = credential.UpdatedAt;

        // Act
        Thread.Sleep(10);
        credential.UpdateExternalId(newExternalId);

        // Assert
        Assert.Equal(newExternalId, credential.ExternalId);
        Assert.True(credential.UpdatedAt > beforeUpdate);
    }

    [Fact]
    public void UpdateExternalId_OAuthProvider_NullExternalId_ThrowsArgumentNullException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var provider = AuthProvider.Google;
        var externalId = "google-123456";

        var credential = new UserCredential(id, userId, provider, externalId);

        // Act & Assert
        Assert.Throws<ArgumentNullException>(() =>
            credential.UpdateExternalId(null!));
    }

    [Fact]
    public void UpdateExternalId_LocalProvider_ThrowsInvalidOperationException()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var passwordHash = "hashed-password";

        var credential = new UserCredential(id, userId, passwordHash);

        // Act & Assert
        var exception = Assert.Throws<InvalidOperationException>(() =>
            credential.UpdateExternalId("some-external-id"));
        
        Assert.Contains("Cannot update external ID for local authentication", exception.Message);
    }

    [Fact]
    public void Constructor_OAuth_DifferentProviders_CreatesCorrectly()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());

        // Act
        var googleCredential = new UserCredential(id, userId, AuthProvider.Google, "google-123");

        // Assert
        Assert.Equal(AuthProvider.Google, googleCredential.Provider);
        Assert.Equal("google-123", googleCredential.ExternalId);
        Assert.Null(googleCredential.PasswordHash);
    }

    [Fact]
    public void UpdatedAt_Timestamp_ChangesOnUpdate()
    {
        // Arrange
        var id = UserCredentialId.Create();
        var userId = new UserId(Guid.NewGuid());
        var credential = new UserCredential(id, userId, "old-hash");
        var originalUpdatedAt = credential.UpdatedAt;

        // Act
        Thread.Sleep(10);
        credential.UpdatePasswordHash("new-hash");

        // Assert
        Assert.True(credential.UpdatedAt > originalUpdatedAt);
    }
}
