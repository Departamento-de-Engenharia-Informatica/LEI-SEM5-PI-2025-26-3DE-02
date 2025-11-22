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
public class ActivationTokenRepositoryTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private ActivationTokenRepository _repository = null!;
    private UserId _testUserId = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();
        _repository = new ActivationTokenRepository(_context);
        _testUserId = new UserId(Guid.NewGuid());
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task AddAsync_ValidActivationToken_AddsToDatabase()
    {
        // Arrange
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "test-activation-token",
            DateTime.UtcNow.AddHours(48));

        // Act
        var result = await _repository.AddAsync(activationToken);

        // Assert
        Assert.NotNull(result);
        var saved = await _repository.GetByTokenAsync("test-activation-token");
        Assert.NotNull(saved);
        Assert.Equal(activationToken.Id, saved.Id);
    }

    [Fact]
    public async Task GetByTokenAsync_ExistingToken_ReturnsToken()
    {
        // Arrange
        var token = "activation-token-123";
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            token,
            DateTime.UtcNow.AddHours(48));
        await _repository.AddAsync(activationToken);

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
    public async Task GetByUserIdAsync_MultipleTokens_ReturnsMostRecent()
    {
        // Arrange
        var olderToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "older-token",
            DateTime.UtcNow.AddHours(48));
        
        await _repository.AddAsync(olderToken);
        
        // Wait a bit to ensure different CreatedAt timestamps
        await Task.Delay(10);
        
        var newerToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "newer-token",
            DateTime.UtcNow.AddHours(48));
        
        await _repository.AddAsync(newerToken);

        // Act
        var result = await _repository.GetByUserIdAsync(_testUserId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("newer-token", result.Token); // Should return the most recent one
    }

    [Fact]
    public async Task GetByUserIdAsync_NoTokens_ReturnsNull()
    {
        // Arrange
        var otherUserId = new UserId(Guid.NewGuid());

        // Act
        var result = await _repository.GetByUserIdAsync(otherUserId);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task UpdateAsync_MarkAsUsed_Persists()
    {
        // Arrange
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "test-token",
            DateTime.UtcNow.AddHours(48));
        await _repository.AddAsync(activationToken);

        // Act
        activationToken.MarkAsUsed();
        await _repository.UpdateAsync(activationToken);

        // Assert
        var updated = await _repository.GetByTokenAsync("test-token");
        Assert.NotNull(updated);
        Assert.True(updated.IsUsed);
        Assert.NotNull(updated.UsedAt);
    }

    [Fact]
    public async Task DeleteByUserIdAsync_MultipleTokens_DeletesAll()
    {
        // Arrange
        var token1 = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "token-1",
            DateTime.UtcNow.AddHours(48));
        var token2 = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "token-2",
            DateTime.UtcNow.AddHours(48));

        await _repository.AddAsync(token1);
        await _repository.AddAsync(token2);

        // Act
        await _repository.DeleteByUserIdAsync(_testUserId);

        // Assert
        var token1Result = await _repository.GetByTokenAsync("token-1");
        var token2Result = await _repository.GetByTokenAsync("token-2");

        Assert.Null(token1Result);
        Assert.Null(token2Result);
    }

    [Fact]
    public async Task DeleteByUserIdAsync_NoTokens_DoesNotThrow()
    {
        // Arrange
        var otherUserId = new UserId(Guid.NewGuid());

        // Act & Assert
        await _repository.DeleteByUserIdAsync(otherUserId); // Should not throw
    }

    [Fact]
    public async Task UpdateAsync_TokenExpiration_Persists()
    {
        // Arrange
        var expiresAt = DateTime.UtcNow.AddHours(48);
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            _testUserId,
            "test-token",
            expiresAt);
        await _repository.AddAsync(activationToken);

        // Act
        var result = await _repository.GetByTokenAsync("test-token");

        // Assert
        Assert.NotNull(result);
        // The expiration time should be approximately the same (within 1 second tolerance)
        Assert.True(Math.Abs((result.ExpiresAt - expiresAt).TotalSeconds) < 1);
    }
}
