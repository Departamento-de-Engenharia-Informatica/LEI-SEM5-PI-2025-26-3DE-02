using Application.Auth.Providers;
using Domain.Auth;
using Domain.Common;
using Microsoft.Extensions.Configuration;
using Application.PrivacyPolicy;
using Microsoft.Extensions.Logging;

namespace Application.Auth;

public class AuthenticationService : IAuthenticationService
{
    private readonly IUserRepository _userRepository;
    private readonly IUserCredentialRepository _userCredentialRepository;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IActivationTokenRepository _activationTokenRepository;
    private readonly ITokenService _tokenService;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;
    private readonly Dictionary<AuthProvider, IAuthenticationProvider> _authProviders;
    private readonly IPrivacyPolicyService _privacyPolicyService;
    private readonly ILogger<AuthenticationService> _logger;

    public AuthenticationService(
        IUserRepository userRepository,
        IUserCredentialRepository userCredentialRepository,
        IRefreshTokenRepository refreshTokenRepository,
        IActivationTokenRepository activationTokenRepository,
        ITokenService tokenService,
        IEmailService emailService,
        IConfiguration configuration,
        IEnumerable<IAuthenticationProvider> authProviders,
        IPrivacyPolicyService privacyPolicyService,
        ILogger<AuthenticationService> logger)
    {
        _userRepository = userRepository;
        _userCredentialRepository = userCredentialRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _activationTokenRepository = activationTokenRepository;
        _tokenService = tokenService;
        _emailService = emailService;
        _configuration = configuration;
        _authProviders = authProviders.ToDictionary(p => p.ProviderType, p => p);
        _privacyPolicyService = privacyPolicyService;
        _logger = logger;
    }

    #region Authentication

    public async Task<AuthResponseDto> AuthenticateAsync(AuthProvider provider, string externalId, string email, string name)
    {
        if (!_authProviders.TryGetValue(provider, out var authProvider))
            throw new InvalidOperationException($"Authentication provider {provider} is not supported");

        var authResult = await authProvider.AuthenticateAsync(new ExternalAuthRequest
        {
            ExternalId = externalId,
            Email = email,
            Name = name
        });

        if (!authResult.IsValid)
            throw new UnauthorizedAccessException(authResult.ErrorMessage ?? "Authentication failed");

        var credential = await _userCredentialRepository.GetByProviderAndExternalIdAsync(provider, externalId);
        User user;

        try
        {
            if (credential == null)
            {
                var existingUser = await _userRepository.GetByEmailAsync(email);
                
                if (existingUser != null)
                {
                    credential = new UserCredential(UserCredentialId.Create(), existingUser.Id, provider, externalId);
                    await _userCredentialRepository.AddAsync(credential);

                    if (!existingUser.IsActive)
                    {
                        existingUser.Reactivate();
                        await _userRepository.UpdateAsync(existingUser);
                    }
                    
                    user = existingUser;
                }
                else
                {
                    user = new User(new UserId(Guid.NewGuid()), email, name, Role.NoPermission);
                    user = await _userRepository.AddAsync(user);
                    
                    credential = new UserCredential(UserCredentialId.Create(), user.Id, provider, externalId);
                    await _userCredentialRepository.AddAsync(credential);
                }
            }
            else
            {
                _logger.LogInformation("Found credential: {CredentialId} for user: {UserId}", credential.Id.AsGuid(), credential.UserId.AsGuid());
                user = await _userRepository.GetByIdAsync(credential.UserId);
                
                if (user == null)
                {
                    _logger.LogWarning("Credential exists but user {UserId} not found. Searching by email as fallback.", credential.UserId.AsGuid());
                    var existingUser = await _userRepository.GetByEmailAsync(email);
                    
                    if (existingUser != null)
                    {
                        _logger.LogInformation("Found user by email: {Email}. Repairing credential link.", email);
                        credential.UpdateUserId(existingUser.Id);
                        await _userCredentialRepository.UpdateAsync(credential);
                        user = existingUser;
                    }
                    else
                    {
                        _logger.LogWarning("User not found by email. Treating as new user and cleaning up orphaned credential.");
                        await _userCredentialRepository.DeleteAsync(credential.Id);
                        
                        user = new User(new UserId(Guid.NewGuid()), email, name, Role.NoPermission);
                        user = await _userRepository.AddAsync(user);
                        
                        credential = new UserCredential(UserCredentialId.Create(), user.Id, provider, externalId);
                        await _userCredentialRepository.AddAsync(credential);
                    }
                }
                else
                {
                    _logger.LogInformation("Successfully retrieved user: {Email}", user.Email);
                }
            }

            user.RecordLogin();
            await _userRepository.UpdateAsync(user);

            return await GenerateAuthResponseAsync(user);
        }
        catch (Exception ex)
        {
            _logger.LogCritical(ex, "AuthService Critical Error: {Message}", ex.Message);
            if (ex.InnerException != null)
            {
                _logger.LogCritical("Inner Exception: {Message}", ex.InnerException.Message);
            }
            throw;
        }
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(string refreshTokenString)
    {
        var refreshToken = await _refreshTokenRepository.GetByTokenAsync(refreshTokenString);

        if (refreshToken == null || !refreshToken.IsValid())
            throw new UnauthorizedAccessException("Invalid or expired refresh token");

        var user = await _userRepository.GetByIdAsync(refreshToken.UserId)
            ?? throw new UnauthorizedAccessException("User not found");

        refreshToken.Revoke();
        await _refreshTokenRepository.UpdateAsync(refreshToken);

        return await GenerateAuthResponseAsync(user);
    }

    public async Task RevokeRefreshTokenAsync(string refreshTokenString)
    {
        var refreshToken = await _refreshTokenRepository.GetByTokenAsync(refreshTokenString);
        if (refreshToken == null) return;

        refreshToken.Revoke();
        await _refreshTokenRepository.UpdateAsync(refreshToken);
    }

    public async Task RevokeAllUserTokensAsync(string userId)
    {
        await _refreshTokenRepository.RevokeAllUserTokensAsync(new UserId(userId));
    }

    private async Task<AuthResponseDto> GenerateAuthResponseAsync(User user)
    {
        var accessToken = _tokenService.GenerateAccessToken(user.Id.AsString(), user.Email, user.Role);
        var refreshTokenString = _tokenService.GenerateRefreshToken();
        var refreshTokenExpiryDays = int.Parse(_configuration["Authentication:Jwt:RefreshTokenExpirationDays"] ?? "30");
        
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            user.Id,
            refreshTokenString,
            DateTime.UtcNow.AddDays(refreshTokenExpiryDays)
        );

        await _refreshTokenRepository.AddAsync(refreshToken);

        var accessTokenExpiryMinutes = int.Parse(_configuration["Authentication:Jwt:ExpirationMinutes"] ?? "30");

        var privacyPolicyStatus = await _privacyPolicyService.GetStatusAsync(user.Id.AsString());

        return new AuthResponseDto(
            accessToken,
            refreshTokenString,
            accessTokenExpiryMinutes * 60,
            refreshTokenExpiryDays * 24 * 60 * 60,
            UserDto.FromDomain(user),
            privacyPolicyStatus
        );
    }

    #endregion

    #region User Management

    public async Task<UserDto?> GetUserByIdAsync(string id)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(id));
        return user != null ? UserDto.FromDomain(user) : null;
    }

    public async Task<UserDto?> GetUserByEmailAsync(string email)
    {
        var user = await _userRepository.GetByEmailAsync(email);
        return user != null ? UserDto.FromDomain(user) : null;
    }

    public async Task<List<UserDto>> GetAllUsersAsync()
    {
        var users = await _userRepository.GetAllAsync();
        return users.Select(UserDto.FromDomain).ToList();
    }

    public async Task<UserDto> CreateUserAsync(CreateUserDto dto)
    {
        var existingUser = await _userRepository.GetByEmailAsync(dto.Email);
        if (existingUser != null)
            throw new BadRequestHttpException("A user with this email already exists");

        if (!Enum.TryParse<Role>(dto.Role, out var role))
            throw new BadRequestHttpException("Invalid role");

        var user = new User(new UserId(Guid.NewGuid()), dto.Email, dto.Name, role, isActive: false);
        user = await _userRepository.AddAsync(user);

        return UserDto.FromDomain(user);
    }

    public async Task<UserDto> UpdateUserRoleAsync(string id, string roleString)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(id))
            ?? throw new NotFoundHttpException("User not found");

        if (!Enum.TryParse<Role>(roleString, out var role))
            throw new BadRequestHttpException("Invalid role");

        user.UpdateRole(role);
        await _userRepository.UpdateAsync(user);

        return UserDto.FromDomain(user);
    }

    public async Task DeleteUserAsync(string id)
    {
        var userId = new UserId(id);
        await _userCredentialRepository.DeleteByUserIdAsync(userId);
        await _activationTokenRepository.DeleteByUserIdAsync(userId);
        await _refreshTokenRepository.RevokeAllUserTokensAsync(userId);
        await _userRepository.DeleteAsync(userId);
    }

    #endregion

    #region Activation

    public async Task<string> CreateActivationTokenAsync(string userId)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(userId))
            ?? throw new NotFoundHttpException("User not found");

        await _activationTokenRepository.DeleteByUserIdAsync(user.Id);

        var token = GenerateSecureToken();
        var expirationHours = int.Parse(_configuration.GetSection("ActivationToken")["ExpirationHours"] ?? "48");
        var expiresAt = DateTime.UtcNow.AddHours(expirationHours);

        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            user.Id,
            token,
            expiresAt
        );

        await _activationTokenRepository.AddAsync(activationToken);

        var frontendUrl = _configuration.GetSection("AppUrls")["FrontendUrl"] ?? "http://localhost:5173";
        var activationLink = $"{frontendUrl}/activate?token={token}";
        
        await _emailService.SendActivationEmailAsync(user.Email, activationLink);

        return token;
    }

    public async Task<ActivationTokenValidationDto> ValidateActivationTokenAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
            throw new BadRequestHttpException("Token is required");

        var activationToken = await _activationTokenRepository.GetByTokenAsync(token)
            ?? throw new NotFoundHttpException("Invalid activation token");

        if (activationToken.IsExpired())
            throw new BadRequestHttpException("Activation token has expired");

        if (activationToken.IsUsed)
            throw new BadRequestHttpException("Activation token has already been used");

        var user = await _userRepository.GetByIdAsync(activationToken.UserId)
            ?? throw new NotFoundHttpException("User not found");

        return new ActivationTokenValidationDto
        {
            UserId = user.Id.AsString(),
            Email = user.Email
        };
    }

    public async Task<ActivationCompleteResponseDto> CompleteActivationAsync(ActivationCompleteRequestDto request)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
            throw new BadRequestHttpException("Token is required");

        if (string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestHttpException("Email is required");

        if (string.IsNullOrWhiteSpace(request.ExternalId))
            throw new BadRequestHttpException("External ID is required");

        var activationToken = await _activationTokenRepository.GetByTokenAsync(request.Token)
            ?? throw new NotFoundHttpException("Invalid activation token");

        if (activationToken.IsExpired())
            throw new BadRequestHttpException("Activation token has expired");

        if (activationToken.IsUsed)
            throw new BadRequestHttpException("Activation token has already been used");

        var user = await _userRepository.GetByIdAsync(activationToken.UserId)
            ?? throw new NotFoundHttpException("User not found");

        if (!user.Email.Equals(request.Email, StringComparison.OrdinalIgnoreCase))
            throw new BadRequestHttpException("Email does not match the user for this activation token");

        var existingCredential = await _userCredentialRepository.GetByProviderAndExternalIdAsync(AuthProvider.Google, request.ExternalId);
        if (existingCredential != null && existingCredential.UserId != user.Id)
            throw new BadRequestHttpException("This Google account is already linked to another user");

        var userCredential = await _userCredentialRepository.GetByUserIdAndProviderAsync(user.Id, AuthProvider.Google);
        if (userCredential == null)
        {
            userCredential = new UserCredential(UserCredentialId.Create(), user.Id, AuthProvider.Google, request.ExternalId);
            await _userCredentialRepository.AddAsync(userCredential);
        }
        else
        {
            userCredential.UpdateExternalId(request.ExternalId);
            await _userCredentialRepository.UpdateAsync(userCredential);
        }

        user.Reactivate();
        user.RecordLogin();
        await _userRepository.UpdateAsync(user);

        activationToken.MarkAsUsed();
        await _activationTokenRepository.UpdateAsync(activationToken);

        var authResponse = await GenerateAuthResponseAsync(user);

        return new ActivationCompleteResponseDto
        {
            UserId = user.Id.AsString(),
            Email = user.Email,
            Message = "Account activated successfully",
            AccessToken = authResponse.AccessToken,
            RefreshToken = authResponse.RefreshToken,
            AccessTokenExpiresIn = authResponse.AccessTokenExpiresIn,
            RefreshTokenExpiresIn = authResponse.RefreshTokenExpiresIn,
            User = authResponse.User,
            PrivacyPolicy = authResponse.PrivacyPolicy
        };
    }

    public async Task CancelUserActivationAsync(string id)
    {
        var userId = new UserId(id);
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new NotFoundHttpException("User not found");

        await _activationTokenRepository.DeleteByUserIdAsync(userId);

        if (!user.IsActive)
        {
            await _userCredentialRepository.DeleteByUserIdAsync(userId);
            await _userRepository.DeleteAsync(userId);
        }
    }

    #endregion

    private string GenerateSecureToken()
    {
        return Convert.ToBase64String(Guid.NewGuid().ToByteArray()) + 
               Convert.ToBase64String(Guid.NewGuid().ToByteArray());
    }
}
