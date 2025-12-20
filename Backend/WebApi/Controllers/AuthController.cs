using Application.Auth;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using WebApi.Configuration;
using WebApi.Filters;
using WebApi.Middleware;
using Domain.Auth;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly Application.Auth.IAuthenticationService _authService;
    private readonly ILogger<AuthController> _logger;
    private readonly AppUrlSettings _appUrlSettings;
    private readonly ITokenService _tokenService;
    private readonly AuthSettings _authSettings;

    public AuthController(
        Application.Auth.IAuthenticationService authService,
        ILogger<AuthController> logger,
        AppUrlSettings appUrlSettings,
        ITokenService tokenService,
        AuthSettings authSettings)
    {
        _authService = authService;
        _logger = logger;
        _appUrlSettings = appUrlSettings;
        _tokenService = tokenService;
        _authSettings = authSettings;
    }

    [HttpPost("service-token")]
    [SkipAuthentication]
    public IActionResult GenerateServiceToken([FromBody] ServiceTokenRequestDto request)
    {
        if (!_authSettings.ServiceAccount.Enabled)
        {
            _logger.LogWarning("Service account token flow invoked but disabled");
            return Unauthorized(new { error = "Service account authentication is disabled" });
        }

        if (!string.Equals(request.ClientId, _authSettings.ServiceAccount.ClientId, StringComparison.Ordinal) ||
            !string.Equals(request.ClientSecret, _authSettings.ServiceAccount.ClientSecret, StringComparison.Ordinal))
        {
            _logger.LogWarning("Invalid service account credentials provided for clientId {ClientId}", request.ClientId);
            return Unauthorized(new { error = "Invalid service account credentials" });
        }

        var token = _tokenService.GenerateAccessToken(
            _authSettings.ServiceAccount.UserId,
            _authSettings.ServiceAccount.Email,
            _authSettings.ServiceAccount.Role);

        var expiresInSeconds = _authSettings.Jwt.ExpirationMinutes * 60;

        return Ok(new ServiceTokenResponseDto(token, expiresInSeconds));
    }

    [HttpGet("login/google")]
    [SkipAuthentication]
    public IActionResult LoginGoogle([FromQuery] string? state)
    {
        var properties = new AuthenticationProperties
        {
            RedirectUri = Url.Action(nameof(GoogleCallback))
        };
        
        // Store state in authentication properties to retrieve after Google auth
        if (!string.IsNullOrWhiteSpace(state))
        {
            properties.Items["state"] = state;
        }
        
        return Challenge(properties, GoogleDefaults.AuthenticationScheme);
    }

    [HttpGet("callback/google")]
    [SkipAuthentication]
    public async Task<IActionResult> GoogleCallback()
    {
        try
        {
            _logger.LogInformation("Google callback started");
            
            var authenticateResult = await HttpContext.AuthenticateAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            
            if (!authenticateResult.Succeeded)
            {
                _logger.LogWarning("Google authentication failed: {Error}", authenticateResult.Failure?.Message);
                return Redirect($"{_appUrlSettings.FrontendUrl}/login?error=authentication_failed");
            }

            var claims = authenticateResult.Principal!.Claims.ToList();
            _logger.LogInformation("Claims received: {Claims}", string.Join(", ", claims.Select(c => $"{c.Type}={c.Value}")));

            var email = claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
            var googleId = claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;
            var name = claims.FirstOrDefault(c => c.Type == ClaimTypes.Name)?.Value;

            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(googleId))
            {
                _logger.LogWarning("Missing required claims from Google. Email: {Email}, GoogleId: {GoogleId}", email, googleId);
                return Redirect($"{_appUrlSettings.FrontendUrl}/login?error=missing_claims");
            }

            // Check if this is an activation callback
            string? state = null;
            authenticateResult.Properties?.Items.TryGetValue("state", out state);
            if (!string.IsNullOrWhiteSpace(state))
            {
                try
                {
                    var stateData = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, string>>(state);
                    if (stateData != null && stateData.ContainsKey("activationToken"))
                    {
                        var activationToken = stateData["activationToken"];
                        _logger.LogInformation("Processing activation for token");

                        // Complete the activation
                        var activationRequest = new ActivationCompleteRequestDto
                        {
                            Token = activationToken,
                            Email = email,
                            ExternalId = googleId
                        };

                        var activationResponse = await _authService.CompleteActivationAsync(activationRequest);

                        _logger.LogInformation("User {Email} activated successfully", email);

                        // Serialize activation response with tokens
                        var activationTokenData = System.Text.Json.JsonSerializer.Serialize(new
                        {
                            accessToken = activationResponse.AccessToken,
                            refreshToken = activationResponse.RefreshToken,
                            accessTokenExpiresIn = activationResponse.AccessTokenExpiresIn,
                            refreshTokenExpiresIn = activationResponse.RefreshTokenExpiresIn,
                            user = new
                            {
                                id = activationResponse.User?.Id,
                                email = activationResponse.User?.Email,
                                name = activationResponse.User?.Name,
                                role = activationResponse.User?.Role
                            },
                            privacyPolicy = activationResponse.PrivacyPolicy
                        });
                        
                        var encodedActivationTokenData = Uri.EscapeDataString(activationTokenData);
                        var activationFrontendUrl = $"{_appUrlSettings.FrontendUrl}/auth/callback?data={encodedActivationTokenData}";
                        
                        _logger.LogInformation("Redirecting to frontend with activation tokens");
                        return Redirect(activationFrontendUrl);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error processing activation state");
                    // Continue with normal login if activation fails
                }
            }

            var authResponse = await _authService.AuthenticateAsync(AuthProvider.Google, googleId, email, name ?? email);

            _logger.LogInformation("User {Email} logged in successfully", email);

            // Serialize tokens and user data for redirect
            var tokenData = System.Text.Json.JsonSerializer.Serialize(new
            {
                accessToken = authResponse.AccessToken,
                refreshToken = authResponse.RefreshToken,
                accessTokenExpiresIn = authResponse.AccessTokenExpiresIn,
                refreshTokenExpiresIn = authResponse.RefreshTokenExpiresIn,
                user = new
                {
                    id = authResponse.User.Id,
                    email = authResponse.User.Email,
                    name = authResponse.User.Name,
                    role = authResponse.User.Role,
                    isActive = authResponse.User.IsActive
                },
                privacyPolicy = authResponse.PrivacyPolicy
            });
            
            var encodedTokenData = Uri.EscapeDataString(tokenData);
            var frontendUrl = $"{_appUrlSettings.FrontendUrl}/auth/callback?data={encodedTokenData}";
            
            _logger.LogInformation("Redirecting to frontend with tokens");
            return Redirect(frontendUrl);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in Google callback");
            return Redirect($"{_appUrlSettings.FrontendUrl}/login?error=server_error");
        }
    }

    [HttpPost("refresh")]
    [SkipAuthentication]
    public async Task<ActionResult<AuthResponseDto>> RefreshToken([FromBody] RefreshTokenRequestDto request)
    {
        try
        {
            var authResponse = await _authService.RefreshTokenAsync(request.RefreshToken);
            return Ok(authResponse);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex, "Refresh token validation failed");
            return Unauthorized(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error refreshing token");
            return StatusCode(500, new { message = "An error occurred while refreshing the token" });
        }
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto request)
    {
        try
        {
            await _authService.RevokeRefreshTokenAsync(request.RefreshToken);
            return Ok(new { message = "Logged out successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error during logout");
            return Ok(new { message = "Logged out" });
        }
    }

    [HttpPost("revoke-all")]
    [AuthorizeRole("Administrator")]
    public async Task<IActionResult> RevokeAllTokens([FromQuery] string userId)
    {
        try
        {
            await _authService.RevokeAllUserTokensAsync(userId);
            return Ok(new { message = "All tokens revoked successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error revoking all tokens");
            return StatusCode(500, new { message = "An error occurred" });
        }
    }

    [HttpGet("activation/validate")]
    [SkipAuthentication]
    public async Task<ActionResult<ActivationTokenValidationDto>> ValidateActivationToken([FromQuery] string token)
    {
        try
        {
            var result = await _authService.ValidateActivationTokenAsync(token);
            return Ok(result);
        }
        catch (Domain.Common.BadRequestHttpException ex)
        {
            _logger.LogWarning(ex, "Invalid activation token");
            return BadRequest(new { message = ex.Message });
        }
        catch (Domain.Common.NotFoundHttpException ex)
        {
            _logger.LogWarning(ex, "Activation token not found");
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error validating activation token");
            return StatusCode(500, new { message = "An error occurred while validating the token" });
        }
    }

    [HttpPost("activation/complete")]
    [SkipAuthentication]
    public async Task<ActionResult<ActivationCompleteResponseDto>> CompleteActivation([FromBody] ActivationCompleteRequestDto request)
    {
        try
        {
            var result = await _authService.CompleteActivationAsync(request);
            return Ok(result);
        }
        catch (Domain.Common.BadRequestHttpException ex)
        {
            _logger.LogWarning(ex, "Invalid activation request");
            return BadRequest(new { message = ex.Message });
        }
        catch (Domain.Common.NotFoundHttpException ex)
        {
            _logger.LogWarning(ex, "Activation token not found");
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error completing activation");
            return StatusCode(500, new { message = "An error occurred while completing activation" });
        }
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> GetCurrentUser()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            if (string.IsNullOrWhiteSpace(userId))
            {
                _logger.LogWarning("User ID not found in token claims");
                return Unauthorized(new { message = "Invalid authentication token" });
            }

            var user = await _authService.GetUserByIdAsync(userId);
            
            if (user == null)
            {
                _logger.LogWarning("User {UserId} not found", userId);
                return NotFound(new { message = "User not found" });
            }

            // Check if user is active
            if (!user.IsActive)
            {
                _logger.LogWarning("Inactive user {UserId} attempted to access profile", userId);
                return StatusCode(403, new { message = "Access denied. User account is inactive." });
            }

            // Check if user has a valid role (not NoPermission)
            if (user.Role == Role.NoPermission.ToString())
            {
                _logger.LogWarning("User {UserId} has no assigned role", userId);
                return StatusCode(403, new { message = "Access denied. No role assigned to this user." });
            }

            return Ok(user);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving current user profile");
            return StatusCode(500, new { message = "An error occurred while retrieving user profile" });
        }
    }
}

public record ServiceTokenRequestDto(string ClientId, string ClientSecret);

public record ServiceTokenResponseDto(string AccessToken, int ExpiresInSeconds);
