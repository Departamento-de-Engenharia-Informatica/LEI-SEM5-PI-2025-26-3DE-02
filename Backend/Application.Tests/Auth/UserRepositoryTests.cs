using Domain.Auth;
using Infrastructure;
using Infrastructure.Auth;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Application.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = agregado e 2 ou + camadas
/// Black-box functional tests with SUT = Aggregate (Domain + Infrastructure layers)
/// Tests repository operations with in-memory database
/// </summary>

[Trait("SUT", "Agregado")]
public class UserRepositoryTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private UserRepository _repository = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();
        _repository = new UserRepository(_context);
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [Fact]
    public async Task AddAsync_ValidUser_AddsToDatabase()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()),
            "test@example.com",
            "Test User",
            Role.Administrator);

        // Act
        var result = await _repository.AddAsync(user);

        // Assert
        var savedUser = await _repository.GetByIdAsync(user.Id);
        Assert.NotNull(savedUser);
        Assert.Equal(user.Id, savedUser.Id);
        Assert.Equal(user.Email, savedUser.Email);
        Assert.Equal(user.Name, savedUser.Name);
    }

    [Fact]
    public async Task GetByIdAsync_ExistingUser_ReturnsUser()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()),
            "test@example.com",
            "Test User");
        await _repository.AddAsync(user);

        // Act
        var result = await _repository.GetByIdAsync(user.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(user.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdAsync_NonExistentUser_ReturnsNull()
    {
        // Arrange
        var nonExistentId = new UserId(Guid.NewGuid());

        // Act
        var result = await _repository.GetByIdAsync(nonExistentId);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetByEmailAsync_ExistingEmail_ReturnsUser()
    {
        // Arrange
        var email = "test@example.com";
        var user = new User(
            new UserId(Guid.NewGuid()),
            email,
            "Test User");
        await _repository.AddAsync(user);

        // Act
        var result = await _repository.GetByEmailAsync(email);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(email, result.Email);
    }

    [Fact]
    public async Task GetByEmailAsync_NonExistentEmail_ReturnsNull()
    {
        // Arrange
        var nonExistentEmail = "nonexistent@example.com";

        // Act
        var result = await _repository.GetByEmailAsync(nonExistentEmail);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetAllAsync_MultipleUsers_ReturnsOrderedByName()
    {
        // Arrange
        var userA = new User(new UserId(Guid.NewGuid()), "a@example.com", "A User");
        var userC = new User(new UserId(Guid.NewGuid()), "c@example.com", "C User");
        var userB = new User(new UserId(Guid.NewGuid()), "b@example.com", "B User");

        await _repository.AddAsync(userA);
        await _repository.AddAsync(userC);
        await _repository.AddAsync(userB);

        // Act
        var result = await _repository.GetAllAsync();

        // Assert
        Assert.Equal(3, result.Count);
        Assert.Equal("A User", result[0].Name);
        Assert.Equal("B User", result[1].Name);
        Assert.Equal("C User", result[2].Name);
    }

    [Fact]
    public async Task GetAllAsync_NoUsers_ReturnsEmptyList()
    {
        // Act
        var result = await _repository.GetAllAsync();

        // Assert
        Assert.Empty(result);
    }

    [Fact]
    public async Task UpdateAsync_ExistingUser_UpdatesDatabase()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()),
            "test@example.com",
            "Original Name");
        await _repository.AddAsync(user);

        // Act
        user.UpdateProfile("Updated Name", "updated@example.com");
        await _repository.UpdateAsync(user);

        // Assert
        var updatedUser = await _repository.GetByIdAsync(user.Id);
        Assert.NotNull(updatedUser);
        Assert.Equal("Updated Name", updatedUser.Name);
        Assert.Equal("updated@example.com", updatedUser.Email);
    }

    [Fact]
    public async Task DeleteAsync_ExistingUser_RemovesFromDatabase()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()),
            "test@example.com",
            "Test User");
        await _repository.AddAsync(user);

        // Act
        await _repository.DeleteAsync(user.Id);

        // Assert
        var deletedUser = await _repository.GetByIdAsync(user.Id);
        Assert.Null(deletedUser);
    }

    [Fact]
    public async Task DeleteAsync_NonExistentUser_DoesNotThrow()
    {
        // Arrange
        var nonExistent = new UserId(Guid.NewGuid());

        // Act & Assert
        await _repository.DeleteAsync(nonExistent); // Should not throw
    }

    [Fact]
    public async Task UpdateAsync_UserRole_Persists()
    {
        // Arrange
        var user = new User(
            new UserId(Guid.NewGuid()),
            "test@example.com",
            "Test User",
            Role.NoPermission);
        await _repository.AddAsync(user);

        // Act
        user.UpdateRole(Role.Administrator);
        await _repository.UpdateAsync(user);

        // Assert
        var updatedUser = await _repository.GetByIdAsync(user.Id);
        Assert.NotNull(updatedUser);
        Assert.Equal(Role.Administrator, updatedUser.Role);
    }
}
