using Domain.Auth;
using Infrastructure;
using Infrastructure.Auth;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = agregado e 2 ou + camadas
/// Black-box functional tests with SUT = Aggregate (Domain + Infrastructure layers)
/// </summary>

[Trait("SUT", "Agregado")]
public class UserCredentialRepositoryTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private UserCredentialRepository _repository = null!;
    private UserId _testUserId = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();
        _repository = new UserCredentialRepository(_context);
        _testUserId = new UserId(Guid.NewGuid());
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task AddAsync_OAuthCredential_AddsToDatabase()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "google-123456");

        // Act
        var result = await _repository.AddAsync(credential);

        // Assert
        Assert.NotNull(result);
        var saved = await _repository.GetByProviderAndExternalIdAsync(AuthProvider.Google, "google-123456");
        Assert.NotNull(saved);
        Assert.Equal(credential.Id, saved.Id);
    }

    [Fact]
    public async Task AddAsync_LocalCredential_AddsToDatabase()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            "hashed-password-123");

        // Act
        var result = await _repository.AddAsync(credential);

        // Assert
        Assert.NotNull(result);
        var saved = await _repository.GetByUserIdAndProviderAsync(_testUserId, AuthProvider.Local);
        Assert.NotNull(saved);
        Assert.Equal(AuthProvider.Local, saved.Provider);
    }

    [Fact]
    public async Task GetByProviderAndExternalIdAsync_ExistingCredential_ReturnsCredential()
    {
        // Arrange
        var externalId = "google-789012";
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            externalId);
        await _repository.AddAsync(credential);

        // Act
        var result = await _repository.GetByProviderAndExternalIdAsync(AuthProvider.Google, externalId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(externalId, result.ExternalId);
        Assert.Equal(AuthProvider.Google, result.Provider);
    }

    [Fact]
    public async Task GetByProviderAndExternalIdAsync_NonExistent_ReturnsNull()
    {
        // Act
        var result = await _repository.GetByProviderAndExternalIdAsync(AuthProvider.Google, "nonexistent");

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetByUserIdAsync_MultipleCredentials_ReturnsAll()
    {
        // Arrange
        var googleCred = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "google-123");
        
        await _repository.AddAsync(googleCred);

        // Act
        var results = await _repository.GetByUserIdAsync(_testUserId);

        // Assert
        Assert.Single(results);
        Assert.Equal(AuthProvider.Google, results[0].Provider);
    }

    [Fact]
    public async Task GetByUserIdAsync_NoCredentials_ReturnsEmptyList()
    {
        // Arrange
        var otherUserId = new UserId(Guid.NewGuid());

        // Act
        var results = await _repository.GetByUserIdAsync(otherUserId);

        // Assert
        Assert.Empty(results);
    }

    [Fact]
    public async Task GetByUserIdAndProviderAsync_ExistingCredential_ReturnsCredential()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "google-123");
        await _repository.AddAsync(credential);

        // Act
        var result = await _repository.GetByUserIdAndProviderAsync(_testUserId, AuthProvider.Google);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(_testUserId, result.UserId);
        Assert.Equal(AuthProvider.Google, result.Provider);
    }

    [Fact]
    public async Task UpdateAsync_PasswordHash_Persists()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            "old-hash");
        await _repository.AddAsync(credential);

        // Act
        credential.UpdatePasswordHash("new-hash");
        await _repository.UpdateAsync(credential);

        // Assert
        var updated = await _repository.GetByUserIdAndProviderAsync(_testUserId, AuthProvider.Local);
        Assert.NotNull(updated);
        Assert.Equal("new-hash", updated.PasswordHash);
    }

    [Fact]
    public async Task UpdateAsync_ExternalId_Persists()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "old-external-id");
        await _repository.AddAsync(credential);

        // Act
        credential.UpdateExternalId("new-external-id");
        await _repository.UpdateAsync(credential);

        // Assert
        var updated = await _repository.GetByProviderAndExternalIdAsync(AuthProvider.Google, "new-external-id");
        Assert.NotNull(updated);
        Assert.Equal("new-external-id", updated.ExternalId);
    }

    [Fact]
    public async Task DeleteAsync_ExistingCredential_RemovesFromDatabase()
    {
        // Arrange
        var credential = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "google-123");
        await _repository.AddAsync(credential);

        // Act
        await _repository.DeleteAsync(credential.Id);

        // Assert
        var deleted = await _repository.GetByProviderAndExternalIdAsync(AuthProvider.Google, "google-123");
        Assert.Null(deleted);
    }

    [Fact]
    public async Task DeleteByUserIdAsync_MultipleCredentials_RemovesAll()
    {
        // Arrange
        var googleCred = new UserCredential(
            UserCredentialId.Create(),
            _testUserId,
            AuthProvider.Google,
            "google-123");

        await _repository.AddAsync(googleCred);

        // Act
        await _repository.DeleteByUserIdAsync(_testUserId);

        // Assert
        var credentials = await _repository.GetByUserIdAsync(_testUserId);
        Assert.Empty(credentials);
    }
}
