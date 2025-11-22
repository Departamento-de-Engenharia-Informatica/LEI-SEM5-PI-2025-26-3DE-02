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
public class RefreshTokenRepositoryTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private RefreshTokenRepository _repository = null!;
    private UserId _testUserId = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();
        _repository = new RefreshTokenRepository(_context);
        _testUserId = new UserId(Guid.NewGuid());
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task AddAsync_ValidRefreshToken_AddsToDatabase()
    {
        // Arrange
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "test-token-123",
            DateTime.UtcNow.AddDays(30));

        // Act
        var result = await _repository.AddAsync(refreshToken);

        // Assert
        Assert.NotNull(result);
        var saved = await _repository.GetByTokenAsync("test-token-123");
        Assert.NotNull(saved);
        Assert.Equal(refreshToken.Id, saved.Id);
    }

    [Fact]
    public async Task GetByTokenAsync_ExistingToken_ReturnsToken()
    {
        // Arrange
        var token = "test-refresh-token";
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            token,
            DateTime.UtcNow.AddDays(30));
        await _repository.AddAsync(refreshToken);

        // Act
        var result = await _repository.GetByTokenAsync(token);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(token, result.Token);
    }

    [Fact]
    public async Task GetByTokenAsync_NonExistentToken_ReturnsNull()
    {
        // Act
        var result = await _repository.GetByTokenAsync("nonexistent-token");

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetByUserIdAsync_MultipleTokens_ReturnsAll()
    {
        // Arrange
        var token1 = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "token-1",
            DateTime.UtcNow.AddDays(30));
        var token2 = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "token-2",
            DateTime.UtcNow.AddDays(30));

        await _repository.AddAsync(token1);
        await _repository.AddAsync(token2);

        // Act
        var results = await _repository.GetByUserIdAsync(_testUserId);

        // Assert
        Assert.Equal(2, results.Count);
    }

    [Fact]
    public async Task GetByUserIdAsync_NoTokens_ReturnsEmptyList()
    {
        // Arrange
        var otherUserId = new UserId(Guid.NewGuid());

        // Act
        var results = await _repository.GetByUserIdAsync(otherUserId);

        // Assert
        Assert.Empty(results);
    }

    [Fact]
    public async Task UpdateAsync_TokenRevocation_Persists()
    {
        // Arrange
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "test-token",
            DateTime.UtcNow.AddDays(30));
        await _repository.AddAsync(refreshToken);

        // Act
        refreshToken.Revoke();
        await _repository.UpdateAsync(refreshToken);

        // Assert
        var updated = await _repository.GetByTokenAsync("test-token");
        Assert.NotNull(updated);
        Assert.True(updated.IsRevoked);
        Assert.NotNull(updated.RevokedAt);
    }

    [Fact]
    public async Task RevokeAllUserTokensAsync_MultipleTokens_RevokesAll()
    {
        // Arrange
        var token1 = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "token-1",
            DateTime.UtcNow.AddDays(30));
        var token2 = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "token-2",
            DateTime.UtcNow.AddDays(30));

        await _repository.AddAsync(token1);
        await _repository.AddAsync(token2);

        // Act
        await _repository.RevokeAllUserTokensAsync(_testUserId);

        // Assert
        var tokens = await _repository.GetByUserIdAsync(_testUserId);
        Assert.All(tokens, token => Assert.True(token.IsRevoked));
    }

    [Fact]
    public async Task DeleteExpiredTokensAsync_OnlyExpired_DeletesCorrectTokens()
    {
        // Arrange
        var expiredToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "expired-token",
            DateTime.UtcNow.AddDays(-1)); // Already expired
        
        var validToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "valid-token",
            DateTime.UtcNow.AddDays(30));

        await _repository.AddAsync(expiredToken);
        await _repository.AddAsync(validToken);

        // Act
        await _repository.DeleteExpiredTokensAsync();

        // Assert
        var expired = await _repository.GetByTokenAsync("expired-token");
        var valid = await _repository.GetByTokenAsync("valid-token");

        Assert.Null(expired); // Should be deleted
        Assert.NotNull(valid); // Should remain
    }

    [Fact]
    public async Task DeleteExpiredTokensAsync_NoExpiredTokens_DoesNotDeleteAnything()
    {
        // Arrange
        var validToken = new RefreshToken(
            RefreshTokenId.Create(),
            _testUserId,
            "valid-token",
            DateTime.UtcNow.AddDays(30));
        await _repository.AddAsync(validToken);

        // Act
        await _repository.DeleteExpiredTokensAsync();

        // Assert
        var tokens = await _repository.GetByUserIdAsync(_testUserId);
        Assert.Single(tokens);
    }
}
