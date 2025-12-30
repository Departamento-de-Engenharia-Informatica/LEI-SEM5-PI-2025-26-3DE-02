using Application.Auth;
using Application.Auth.Providers;
using Application.PrivacyPolicy;
using Domain.Auth;
using Infrastructure;
using Infrastructure.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;

namespace Application.Tests.Auth;

[Trait("SUT", "Aplicação")]
public class AuthenticationServiceTests : IAsyncLifetime
{
    private ApplicationDbContext _context = null!;
    private IUserRepository _userRepository = null!;
    private IUserCredentialRepository _userCredentialRepository = null!;
    private IRefreshTokenRepository _refreshTokenRepository = null!;
    private IActivationTokenRepository _activationTokenRepository = null!;
    private ITokenService _tokenService = null!;
    private IEmailService _emailService = null!;
    private IConfiguration _configuration = null!;
    private AuthenticationService _authService = null!;
    private IAuthenticationProvider _mockGoogleProvider = null!;
    private IPrivacyPolicyService _privacyPolicyService = null!;
    private ILogger<AuthenticationService> _logger = null!;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        await _context.Database.EnsureCreatedAsync();

        _userRepository = new UserRepository(_context);
        _userCredentialRepository = new UserCredentialRepository(_context);
        _refreshTokenRepository = new RefreshTokenRepository(_context);
        _activationTokenRepository = new ActivationTokenRepository(_context);

        // Setup configuration
        var inMemorySettings = new Dictionary<string, string>
        {
            {"Authentication:Jwt:SecretKey", "ThisIsAVerySecureSecretKeyForTestingPurposesOnly12345"},
            {"Authentication:Jwt:Issuer", "TestIssuer"},
            {"Authentication:Jwt:Audience", "TestAudience"},
            {"Authentication:Jwt:ExpirationMinutes", "30"},
            {"Authentication:Jwt:RefreshTokenExpirationDays", "30"},
            {"ActivationToken:ExpirationHours", "48"},
            {"AppUrls:FrontendUrl", "http://localhost:5173"}
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(inMemorySettings!)
            .Build();

        _tokenService = new TokenService(_configuration);
        _emailService = new MockEmailService();
        _mockGoogleProvider = new MockGoogleAuthProvider();
        _privacyPolicyService = new MockPrivacyPolicyService();
        _logger = new Mock<ILogger<AuthenticationService>>().Object;

        _authService = new AuthenticationService(
            _userRepository,
            _userCredentialRepository,
            _refreshTokenRepository,
            _activationTokenRepository,
            _tokenService,
            _emailService,
            _configuration,
            new List<IAuthenticationProvider> { _mockGoogleProvider },
            _privacyPolicyService,
            _logger
        );
    }

    public async Task DisposeAsync()
    {
        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    #region US 3.2.1 - OAuth2/OpenID Connect Integration Tests

    /// <summary>
    /// Testa que um utilizador não autenticado pode autenticar-se usando Google OAuth2
    /// e que o sistema não armazena passwords (apenas externalId)
    /// Critério de Aceitação: Integração com IAM externo, sem armazenamento de passwords
    /// </summary>
    [Fact]
    public async Task AuthenticateAsync_WithGoogleProvider_CreatesUserWithoutPassword()
    {
        // Arrange
        var externalId = "google-123456";
        var email = "user@example.com";
        var name = "Test User";

        // Act
        var response = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);

        // Assert
        Assert.NotNull(response);
        Assert.NotNull(response.AccessToken);
        Assert.NotNull(response.RefreshToken);
        Assert.Equal(email, response.User.Email);
        Assert.Equal(name, response.User.Name);

        // Verify user was created in database
        var user = await _userRepository.GetByEmailAsync(email);
        Assert.NotNull(user);
        Assert.Equal(Role.NoPermission, user.Role); // Default role for new users

        // Verify credential was created (external ID, not password)
        var credential = await _userCredentialRepository.GetByProviderAndExternalIdAsync(AuthProvider.Google, externalId);
        Assert.NotNull(credential);
        Assert.Equal(AuthProvider.Google, credential.Provider);
        Assert.Equal(externalId, credential.ExternalId);
    }

    /// <summary>
    /// Testa que um token de acesso válido é retornado após autenticação bem-sucedida
    /// Critério de Aceitação: Access token válido disponível para o front-end
    /// </summary>
    [Fact]
    public async Task AuthenticateAsync_ReturnsValidAccessToken()
    {
        // Arrange
        var externalId = "google-789012";
        var email = "token.user@example.com";
        var name = "Token User";

        // Act
        var response = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);

        // Assert
        Assert.NotNull(response.AccessToken);
        Assert.True(response.AccessTokenExpiresIn > 0);

        // Verify token can be validated
        var tokenValidation = await _tokenService.ValidateTokenAsync(response.AccessToken);
        Assert.True(tokenValidation.IsValid);
        Assert.Equal(response.User.Id, tokenValidation.UserId);
        Assert.Equal(email, tokenValidation.Email);
    }

    /// <summary>
    /// Testa que utilizadores existentes podem autenticar-se novamente sem criar duplicados
    /// Critério de Aceitação: Sistema deve reconhecer utilizadores existentes
    /// </summary>
    [Fact]
    public async Task AuthenticateAsync_ExistingUser_DoesNotCreateDuplicate()
    {
        // Arrange
        var externalId = "google-existing-123";
        var email = "existing@example.com";
        var name = "Existing User";

        // First authentication
        var firstResponse = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);

        // Act - Second authentication with same credentials
        var secondResponse = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);

        // Assert
        Assert.Equal(firstResponse.User.Id, secondResponse.User.Id);
        Assert.NotNull(secondResponse.User.LastLoginAt); // Login timestamp updated

        // Verify only one user exists
        var allUsers = await _userRepository.GetAllAsync();
        var matchingUsers = allUsers.Where(u => u.Email == email).ToList();
        Assert.Single(matchingUsers);
    }

    /// <summary>
    /// Testa que o refresh token permite renovar o access token sem nova autenticação
    /// Critério de Aceitação: Sistema deve suportar renovação de tokens
    /// </summary>
    [Fact]
    public async Task RefreshTokenAsync_ValidToken_ReturnsNewAccessToken()
    {
        // Arrange - Authenticate first
        var externalId = "google-refresh-test";
        var email = "refresh@example.com";
        var name = "Refresh User";
        var authResponse = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);
        var originalRefreshToken = authResponse.RefreshToken;

        // Act
        var refreshResponse = await _authService.RefreshTokenAsync(originalRefreshToken);

        // Assert
        Assert.NotNull(refreshResponse.AccessToken);
        Assert.NotNull(refreshResponse.RefreshToken);
        Assert.NotEqual(authResponse.AccessToken, refreshResponse.AccessToken); // New token generated
        Assert.NotEqual(originalRefreshToken, refreshResponse.RefreshToken); // New refresh token
        Assert.Equal(authResponse.User.Id, refreshResponse.User.Id);
    }

    /// <summary>
    /// Testa que tokens inválidos ou expirados são rejeitados
    /// Critério de Aceitação: Segurança - apenas tokens válidos são aceites
    /// </summary>
    [Fact]
    public async Task RefreshTokenAsync_InvalidToken_ThrowsUnauthorized()
    {
        // Arrange
        var invalidToken = "invalid-refresh-token-12345";

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedAccessException>(
            async () => await _authService.RefreshTokenAsync(invalidToken)
        );
    }

    /// <summary>
    /// Testa que o logout revoga o refresh token
    /// Critério de Aceitação: Logout deve limpar tokens/session data
    /// </summary>
    [Fact]
    public async Task RevokeRefreshTokenAsync_ValidToken_RevokesToken()
    {
        // Arrange - Authenticate first
        var externalId = "google-logout-test";
        var email = "logout@example.com";
        var name = "Logout User";
        var authResponse = await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);
        var refreshToken = authResponse.RefreshToken;

        // Act
        await _authService.RevokeRefreshTokenAsync(refreshToken);

        // Assert - Try to use revoked token
        await Assert.ThrowsAsync<UnauthorizedAccessException>(
            async () => await _authService.RefreshTokenAsync(refreshToken)
        );
    }

    /// <summary>
    /// Testa que o sistema não armazena passwords - apenas external IDs
    /// Critério de Aceitação: Sistema não deve gerir armazenamento de passwords
    /// </summary>
    [Fact]
    public async Task AuthenticateAsync_NoPasswordStorage_OnlyExternalId()
    {
        // Arrange
        var externalId = "google-no-password-test";
        var email = "nopassword@example.com";
        var name = "No Password User";

        // Act
        await _authService.AuthenticateAsync(AuthProvider.Google, externalId, email, name);

        // Assert
        var credential = await _userCredentialRepository.GetByProviderAndExternalIdAsync(AuthProvider.Google, externalId);
        Assert.NotNull(credential);
        
        // Verify credential has provider and externalId for OAuth
        Assert.Equal(AuthProvider.Google, credential.Provider);
        Assert.Equal(externalId, credential.ExternalId);
        
        // For OAuth providers, PasswordHash should be null (passwords only for local auth)
        Assert.Null(credential.PasswordHash);
    }

    #endregion

    #region Helper Classes

    /// <summary>
    /// Mock implementation of IEmailService for testing
    /// </summary>
    private class MockEmailService : IEmailService
    {
        public Task SendActivationEmailAsync(string toEmail, string activationLink)
        {
            // Mock implementation - do nothing
            return Task.CompletedTask;
        }
    }

    /// <summary>
    /// Mock implementation of Google authentication provider for testing
    /// </summary>
    private class MockGoogleAuthProvider : IAuthenticationProvider
    {
        public AuthProvider ProviderType => AuthProvider.Google;

        public Task<ExternalAuthResult> AuthenticateAsync(ExternalAuthRequest request)
        {
            // Mock successful authentication
            return Task.FromResult(new ExternalAuthResult
            {
                IsValid = true,
                ExternalId = request.ExternalId,
                Email = request.Email,
                Name = request.Name
            });
        }
    }

    /// <summary>
    /// Mock implementation of IPrivacyPolicyService for testing
    /// </summary>
    private class MockPrivacyPolicyService : IPrivacyPolicyService
    {
        public Task<PrivacyPolicyDto?> GetCurrentAsync()
        {
            // Return null indicating no privacy policy exists
            return Task.FromResult<PrivacyPolicyDto?>(null);
        }

        public Task<List<PrivacyPolicyHistoryItemDto>> GetHistoryAsync()
        {
            return Task.FromResult(new List<PrivacyPolicyHistoryItemDto>());
        }

        public Task<PrivacyPolicyDto> PublishAsync(PublishPrivacyPolicyRequestDto request)
        {
            throw new NotImplementedException();
        }

        public Task<PrivacyPolicyStatusDto> GetStatusAsync(string userId)
        {
            // Return empty status for testing
            return Task.FromResult(PrivacyPolicyStatusDto.Empty());
        }

        public Task AcknowledgeAsync(string userId, int version)
        {
            return Task.CompletedTask;
        }
    }

    #endregion
}
