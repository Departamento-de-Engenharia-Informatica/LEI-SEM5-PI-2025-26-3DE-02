using Application.Auth;
using Domain.Auth;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using WebApi.Configuration;
using WebApi.Middleware;

namespace WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ITokenService _tokenService;
    private readonly IUserService _userService;
    private readonly ILogger<AuthController> _logger;
    private readonly AppUrlSettings _appUrlSettings;

    public AuthController(
        ITokenService tokenService, 
        IUserService userService, 
        ILogger<AuthController> logger,
        AppUrlSettings appUrlSettings)
    {
        _tokenService = tokenService;
        _userService = userService;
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

            // Get or create user in database
            var userDto = await _userService.GetOrCreateUserAsync(googleId, email, name ?? email);
            
            // Parse role from string to enum
            if (!Enum.TryParse<Role>(userDto.Role, out var role))
            {
                role = Role.NoPermission;
            }
            
            // Generate JWT token with user's role from database
            var token = _tokenService.GenerateToken(userDto.Id, userDto.Email, role);
            
            _logger.LogInformation("User {Email} logged in successfully via Google with role {Role}", email, userDto.Role);

            // Redirect to frontend with token and user data
            var userJson = System.Text.Json.JsonSerializer.Serialize(new
            {
                id = userDto.Id,
                email = userDto.Email,
                name = userDto.Name,
                role = userDto.Role
            });
            
            var encodedUser = Uri.EscapeDataString(userJson);
            var frontendUrl = $"{_appUrlSettings.FrontendUrl}/auth/callback?token={token}&user={encodedUser}";
            
            _logger.LogInformation("Redirecting to frontend: {Url}", frontendUrl);
            return Redirect(frontendUrl);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in Google callback");
            return Redirect($"{_appUrlSettings.FrontendUrl}/login?error=server_error");
        }
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        return Ok(new { message = "Logged out successfully" });
    }
}
