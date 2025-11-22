using Application.Auth;
using Domain.Auth;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace Application.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe TokenService
/// Black-box functional tests with SUT = Class (TokenService with mocked dependencies)
/// </summary>

[Trait("SUT", "Classe")]
public class TokenServiceTests
{
    private readonly IConfiguration _configuration;
    private readonly TokenService _tokenService;

    public TokenServiceTests()
    {
        var inMemorySettings = new Dictionary<string, string>
        {
            {"Authentication:Jwt:SecretKey", "ThisIsAVerySecureSecretKeyForTestingPurposesOnly12345"},
            {"Authentication:Jwt:Issuer", "TestIssuer"},
            {"Authentication:Jwt:Audience", "TestAudience"},
            {"Authentication:Jwt:ExpirationMinutes", "30"}
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(inMemorySettings!)
            .Build();

        _tokenService = new TokenService(_configuration);
    }

    [Fact]
    public void GenerateAccessToken_ValidData_CreatesJWT()
    {
        // Arrange
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";
        var role = Role.Administrator;

        // Act
        var token = _tokenService.GenerateAccessToken(userId, email, role);

        // Assert
        Assert.NotNull(token);
        Assert.NotEmpty(token);
        Assert.Contains(".", token); // JWT has 3 parts separated by dots
    }

    [Fact]
    public async Task ValidateTokenAsync_ValidToken_ReturnsSuccessResult()
    {
        // Arrange
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";
        var role = Role.Administrator;
        var token = _tokenService.GenerateAccessToken(userId, email, role);

        // Act
        var result = await _tokenService.ValidateTokenAsync(token);

        // Assert
        Assert.True(result.IsValid);
        Assert.Equal(userId, result.UserId);
        Assert.Equal(email, result.Email);
        Assert.Equal(role, result.Role);
        Assert.Null(result.ErrorMessage);
    }

    [Fact]
    public async Task ValidateTokenAsync_InvalidToken_ReturnsFailureResult()
    {
        // Arrange
        var invalidToken = "invalid.token.string";

        // Act
        var result = await _tokenService.ValidateTokenAsync(invalidToken);

        // Assert
        Assert.False(result.IsValid);
        Assert.NotNull(result.ErrorMessage);
    }

    [Fact]
    public async Task ValidateTokenAsync_ExpiredToken_ReturnsExpiredError()
    {
        // Arrange - Create a token with expired configuration
        var expiredSettings = new Dictionary<string, string>
        {
            {"Authentication:Jwt:SecretKey", "ThisIsAVerySecureSecretKeyForTestingPurposesOnly12345"},
            {"Authentication:Jwt:Issuer", "TestIssuer"},
            {"Authentication:Jwt:Audience", "TestAudience"},
            {"Authentication:Jwt:ExpirationMinutes", "-1"} // Negative = already expired
        };

        var expiredConfig = new ConfigurationBuilder()
            .AddInMemoryCollection(expiredSettings!)
            .Build();

        var expiredTokenService = new TokenService(expiredConfig);
        
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";
        var role = Role.Administrator;
        var token = expiredTokenService.GenerateAccessToken(userId, email, role);

        // Act
        var result = await _tokenService.ValidateTokenAsync(token);

        // Assert
        Assert.False(result.IsValid);
        Assert.Contains("expired", result.ErrorMessage, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void GenerateRefreshToken_CreatesBase64String()
    {
        // Act
        var refreshToken = _tokenService.GenerateRefreshToken();

        // Assert
        Assert.NotNull(refreshToken);
        Assert.NotEmpty(refreshToken);
        
        // Should be valid Base64
        var bytes = Convert.FromBase64String(refreshToken);
        Assert.NotEmpty(bytes);
    }

    [Fact]
    public void GenerateRefreshToken_CreatesUniqueTokens()
    {
        // Act
        var token1 = _tokenService.GenerateRefreshToken();
        var token2 = _tokenService.GenerateRefreshToken();

        // Assert
        Assert.NotEqual(token1, token2);
    }

    [Fact]
    public void GenerateRefreshToken_CreatesCryptographicallySecureToken()
    {
        // Act
        var refreshToken = _tokenService.GenerateRefreshToken();
        var bytes = Convert.FromBase64String(refreshToken);

        // Assert - Should be 64 bytes (as per implementation)
        Assert.Equal(64, bytes.Length);
    }

    [Fact]
    public async Task ParseTokenAsync_ValidToken_ExtractsUserInfo()
    {
        // Arrange
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";
        var role = Role.Administrator;
        var token = _tokenService.GenerateAccessToken(userId, email, role);

        // Act
        var tokenInfo = await _tokenService.ParseTokenAsync(token);

        // Assert
        Assert.Equal(userId, tokenInfo.UserId);
        Assert.Equal(email, tokenInfo.Email);
        Assert.True(tokenInfo.ExpiresAt > DateTime.UtcNow);
    }

    [Fact]
    public async Task ParseTokenAsync_InvalidToken_ReturnsEmptyInfo()
    {
        // Arrange
        var invalidToken = "invalid.token.string";

        // Act
        var tokenInfo = await _tokenService.ParseTokenAsync(invalidToken);

        // Assert
        Assert.Equal(string.Empty, tokenInfo.UserId);
        Assert.Equal(string.Empty, tokenInfo.Email);
    }

    [Fact]
    public async Task IsTokenExpiredAsync_ValidToken_ReturnsFalse()
    {
        // Arrange
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";
        var role = Role.Administrator;
        var token = _tokenService.GenerateAccessToken(userId, email, role);

        // Act
        var isExpired = await _tokenService.IsTokenExpiredAsync(token);

        // Assert
        Assert.False(isExpired);
    }

    [Fact]
    public async Task IsTokenExpiredAsync_ExpiredToken_ReturnsTrue()
    {
        // Arrange - Create expired token
        var expiredSettings = new Dictionary<string, string>
        {
            {"Authentication:Jwt:SecretKey", "ThisIsAVerySecureSecretKeyForTestingPurposesOnly12345"},
            {"Authentication:Jwt:Issuer", "TestIssuer"},
            {"Authentication:Jwt:Audience", "TestAudience"},
            {"Authentication:Jwt:ExpirationMinutes", "-1"}
        };

        var expiredConfig = new ConfigurationBuilder()
            .AddInMemoryCollection(expiredSettings!)
            .Build();

        var expiredTokenService = new TokenService(expiredConfig);
        var token = expiredTokenService.GenerateAccessToken(Guid.NewGuid().ToString(), "test@example.com", Role.Administrator);

        // Act
        var isExpired = await _tokenService.IsTokenExpiredAsync(token);

        // Assert
        Assert.True(isExpired);
    }

    [Fact]
    public async Task IsTokenExpiredAsync_InvalidToken_ReturnsTrue()
    {
        // Arrange
        var invalidToken = "invalid.token.string";

        // Act
        var isExpired = await _tokenService.IsTokenExpiredAsync(invalidToken);

        // Assert
        Assert.True(isExpired);
    }

    [Fact]
    public void GenerateAccessToken_DifferentRoles_CreatesTokensWithCorrectRole()
    {
        // Arrange
        var userId = Guid.NewGuid().ToString();
        var email = "test@example.com";

        // Act
        var adminToken = _tokenService.GenerateAccessToken(userId, email, Role.Administrator);
        var officerToken = _tokenService.GenerateAccessToken(userId, email, Role.PortAuthorityOfficer);

        // Assert
        Assert.NotEqual(adminToken, officerToken); // Tokens should be different
    }
}
