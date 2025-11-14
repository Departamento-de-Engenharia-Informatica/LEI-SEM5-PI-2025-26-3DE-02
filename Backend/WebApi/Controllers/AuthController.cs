using Application.Auth;
using Application.Auth.Dtos;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using WebApi.Configuration;
using WebApi.Filters;
using WebApi.Middleware;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IActivationService _activationService;
    private readonly ILogger<AuthController> _logger;
    private readonly AppUrlSettings _appUrlSettings;

    public AuthController(
        IAuthService authService,
        IActivationService activationService,
        ILogger<AuthController> logger,
        AppUrlSettings appUrlSettings)
    {
        _authService = authService;
        _activationService = activationService;
        _logger = logger;
        _appUrlSettings = appUrlSettings;
    }

    [HttpGet("login/google")]
    [SkipAuthentication]
    public IActionResult LoginGoogle()
    {
        var properties = new AuthenticationProperties
        {
            RedirectUri = Url.Action(nameof(GoogleCallback))
        };
        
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

            var authResponse = await _authService.AuthenticateWithGoogleAsync(
                googleId,
                email,
                name ?? email
            );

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
                    role = authResponse.User.Role
                }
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
            var result = await _activationService.ValidateActivationTokenAsync(token);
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
            var result = await _activationService.CompleteActivationAsync(request);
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
}
