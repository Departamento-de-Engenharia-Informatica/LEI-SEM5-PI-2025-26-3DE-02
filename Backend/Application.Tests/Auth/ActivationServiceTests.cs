using Application.Auth;
using Application.Auth.Dtos;
using Domain.Auth;
using Domain.Common;
using Microsoft.Extensions.Configuration;
using Moq;
using Xunit;

namespace Application.Tests.Auth;

public class ActivationServiceTests
{
    private readonly Mock<IActivationTokenRepository> _mockActivationTokenRepository;
    private readonly Mock<IUserRepository> _mockUserRepository;
    private readonly Mock<IEmailService> _mockEmailService;
    private readonly Mock<IConfiguration> _mockConfiguration;
    private readonly Mock<IConfigurationSection> _mockConfigSection;
    private readonly ActivationService _service;

    public ActivationServiceTests()
    {
        _mockActivationTokenRepository = new Mock<IActivationTokenRepository>();
        _mockUserRepository = new Mock<IUserRepository>();
        _mockEmailService = new Mock<IEmailService>();
        _mockConfiguration = new Mock<IConfiguration>();
        _mockConfigSection = new Mock<IConfigurationSection>();

        _mockConfiguration.Setup(c => c.GetSection("ActivationToken")).Returns(_mockConfigSection.Object);
        _mockConfigSection.Setup(s => s["ExpirationHours"]).Returns("48");
        
        var appUrlSection = new Mock<IConfigurationSection>();
        _mockConfiguration.Setup(c => c.GetSection("AppUrls")).Returns(appUrlSection.Object);
        appUrlSection.Setup(s => s["FrontendUrl"]).Returns("http://localhost:5173");

        _service = new ActivationService(
            _mockActivationTokenRepository.Object,
            _mockUserRepository.Object,
            _mockEmailService.Object,
            _mockConfiguration.Object);
    }

    [Fact]
    public async Task CreateActivationTokenAsync_ValidUser_CreatesTokenAndSendsEmail()
    {
        var userId = new UserId(Guid.NewGuid());
        var user = new User(userId, "google123", "test@example.com", "Test User", Role.NoPermission);

        _mockUserRepository.Setup(r => r.GetByIdAsync(It.IsAny<UserId>())).ReturnsAsync(user);
        _mockActivationTokenRepository.Setup(r => r.DeleteByUserIdAsync(It.IsAny<UserId>())).Returns(Task.CompletedTask);
        _mockActivationTokenRepository.Setup(r => r.AddAsync(It.IsAny<ActivationToken>()))
            .ReturnsAsync((ActivationToken t) => t);
        _mockEmailService.Setup(e => e.SendActivationEmailAsync(It.IsAny<string>(), It.IsAny<string>()))
            .Returns(Task.CompletedTask);

        var result = await _service.CreateActivationTokenAsync(userId.AsString());

        Assert.NotNull(result);
        Assert.NotEmpty(result);
        _mockActivationTokenRepository.Verify(r => r.DeleteByUserIdAsync(userId), Times.Once);
        _mockActivationTokenRepository.Verify(r => r.AddAsync(It.IsAny<ActivationToken>()), Times.Once);
        _mockEmailService.Verify(e => e.SendActivationEmailAsync(user.Email, It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public async Task CreateActivationTokenAsync_UserNotFound_ThrowsNotFoundException()
    {
        _mockUserRepository.Setup(r => r.GetByIdAsync(It.IsAny<UserId>())).ReturnsAsync((User?)null);

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.CreateActivationTokenAsync(Guid.NewGuid().ToString()));

        _mockActivationTokenRepository.Verify(r => r.AddAsync(It.IsAny<ActivationToken>()), Times.Never);
        _mockEmailService.Verify(e => e.SendActivationEmailAsync(It.IsAny<string>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task ValidateActivationTokenAsync_ValidToken_ReturnsUserInfo()
    {
        var userId = new UserId(Guid.NewGuid());
        var user = new User(userId, "google123", "test@example.com", "Test User", Role.NoPermission);
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "validtoken",
            DateTime.UtcNow.AddHours(24));

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync(activationToken);
        _mockUserRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(user);

        var result = await _service.ValidateActivationTokenAsync("validtoken");

        Assert.NotNull(result);
        Assert.Equal(user.Id.AsString(), result.UserId);
        Assert.Equal(user.Email, result.Email);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task ValidateActivationTokenAsync_EmptyToken_ThrowsBadRequestException(string token)
    {
        await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.ValidateActivationTokenAsync(token));
    }

    [Fact]
    public async Task ValidateActivationTokenAsync_NullToken_ThrowsBadRequestException()
    {
        await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.ValidateActivationTokenAsync(null!));
    }

    [Fact]
    public async Task ValidateActivationTokenAsync_TokenNotFound_ThrowsNotFoundException()
    {
        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync((ActivationToken?)null);

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.ValidateActivationTokenAsync("invalidtoken"));
    }

    [Fact]
    public async Task ValidateActivationTokenAsync_ExpiredToken_ThrowsBadRequestException()
    {
        var userId = new UserId(Guid.NewGuid());
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "expiredtoken",
            DateTime.UtcNow.AddHours(-1));

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync(activationToken);

        var ex = await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.ValidateActivationTokenAsync("expiredtoken"));
        
        Assert.Contains("expired", ex.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task ValidateActivationTokenAsync_UsedToken_ThrowsBadRequestException()
    {
        var userId = new UserId(Guid.NewGuid());
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "usedtoken",
            DateTime.UtcNow.AddHours(24));
        activationToken.MarkAsUsed();

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync(activationToken);

        var ex = await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.ValidateActivationTokenAsync("usedtoken"));
        
        Assert.Contains("already been used", ex.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CompleteActivationAsync_ValidRequest_ActivatesUser()
    {
        var userId = new UserId(Guid.NewGuid());
        var user = new User(userId, "google123", "test@example.com", "Test User", Role.PortAuthorityOfficer, false);
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "validtoken",
            DateTime.UtcNow.AddHours(24));

        var request = new ActivationCompleteRequestDto
        {
            Token = "validtoken",
            Email = "test@example.com",
            ExternalId = "google123"
        };

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(request.Token)).ReturnsAsync(activationToken);
        _mockUserRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(user);
        _mockUserRepository.Setup(r => r.UpdateAsync(It.IsAny<User>())).ReturnsAsync((User u) => u);
        _mockActivationTokenRepository.Setup(r => r.UpdateAsync(It.IsAny<ActivationToken>()))
            .ReturnsAsync((ActivationToken t) => t);

        var result = await _service.CompleteActivationAsync(request);

        Assert.NotNull(result);
        Assert.Equal(user.Id.AsString(), result.UserId);
        Assert.Equal(user.Email, result.Email);
        _mockUserRepository.Verify(r => r.UpdateAsync(It.Is<User>(u => u.IsActive)), Times.Once);
        _mockActivationTokenRepository.Verify(r => r.UpdateAsync(It.Is<ActivationToken>(t => t.IsUsed)), Times.Once);
    }

    [Fact]
    public async Task CompleteActivationAsync_EmailMismatch_ThrowsBadRequestException()
    {
        var userId = new UserId(Guid.NewGuid());
        var user = new User(userId, "google123", "test@example.com", "Test User", Role.PortAuthorityOfficer, false);
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "validtoken",
            DateTime.UtcNow.AddHours(24));

        var request = new ActivationCompleteRequestDto
        {
            Token = "validtoken",
            Email = "wrong@example.com",
            ExternalId = "google123"
        };

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(request.Token)).ReturnsAsync(activationToken);
        _mockUserRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(user);

        var ex = await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.CompleteActivationAsync(request));
        
        Assert.Contains("Email does not match", ex.Message);
        _mockUserRepository.Verify(r => r.UpdateAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task CompleteActivationAsync_ExternalIdMismatch_ThrowsBadRequestException()
    {
        var userId = new UserId(Guid.NewGuid());
        var user = new User(userId, "google123", "test@example.com", "Test User", Role.PortAuthorityOfficer, false);
        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            userId,
            "validtoken",
            DateTime.UtcNow.AddHours(24));

        var request = new ActivationCompleteRequestDto
        {
            Token = "validtoken",
            Email = "test@example.com",
            ExternalId = "wrongid"
        };

        _mockActivationTokenRepository.Setup(r => r.GetByTokenAsync(request.Token)).ReturnsAsync(activationToken);
        _mockUserRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(user);

        var ex = await Assert.ThrowsAsync<BadRequestHttpException>(async () =>
            await _service.CompleteActivationAsync(request));
        
        Assert.Contains("External ID does not match", ex.Message);
        _mockUserRepository.Verify(r => r.UpdateAsync(It.IsAny<User>()), Times.Never);
    }
}
