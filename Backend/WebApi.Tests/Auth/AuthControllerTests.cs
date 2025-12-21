using Application.Auth;
using Domain.Auth;
using Domain.Common;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;
using WebApi.Configuration;
using WebApi.Controllers;
using System.Security.Claims;

namespace WebApi.Tests.Auth;


[Trait("SUT", "Classe")]
public class AuthControllerTests
{
    private readonly Mock<IAuthenticationService> _authServiceMock;
    private readonly Mock<ITokenService> _tokenServiceMock;
    private readonly Mock<ILogger<AuthController>> _loggerMock;
    private readonly AppUrlSettings _appUrlSettings;
    private readonly AuthSettings _authSettings;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _authServiceMock = new Mock<IAuthenticationService>();
        _tokenServiceMock = new Mock<ITokenService>();
        _loggerMock = new Mock<ILogger<AuthController>>();
        
        _appUrlSettings = new AppUrlSettings { FrontendUrl = "http://localhost:5173" };
        _authSettings = new AuthSettings
        {
            Jwt = new JwtSettings { ExpirationMinutes = 30 },
            ServiceAccount = new ServiceAccountSettings
            {
                Enabled = true,
                ClientId = "test-client",
                ClientSecret = "test-secret",
                UserId = "service-user-id",
                Email = "service@example.com",
                Role = Role.Administrator
            }
        };

        _controller = new AuthController(
            _authServiceMock.Object,
            _loggerMock.Object,
            _appUrlSettings,
            _tokenServiceMock.Object,
            _authSettings);
    }

    #region Service Token Tests

    [Fact]
    public void GenerateServiceToken_ValidCredentials_ReturnsOkWithToken()
    {
        // Arrange
        var request = new ServiceTokenRequestDto("test-client", "test-secret");
        var expectedToken = "generated-token-123";
        
        _tokenServiceMock
            .Setup(x => x.GenerateAccessToken(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<Role>()))
            .Returns(expectedToken);

        // Act
        var result = _controller.GenerateServiceToken(request);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var response = Assert.IsType<ServiceTokenResponseDto>(okResult.Value);
        Assert.Equal(expectedToken, response.AccessToken);
        Assert.Equal(1800, response.ExpiresInSeconds); // 30 minutes * 60
    }

    [Fact]
    public void GenerateServiceToken_InvalidClientId_ReturnsUnauthorized()
    {
        // Arrange
        var request = new ServiceTokenRequestDto("wrong-client", "test-secret");

        // Act
        var result = _controller.GenerateServiceToken(request);

        // Assert
        var unauthorizedResult = Assert.IsType<UnauthorizedObjectResult>(result);
        Assert.NotNull(unauthorizedResult.Value);
    }

    [Fact]
    public void GenerateServiceToken_InvalidClientSecret_ReturnsUnauthorized()
    {
        // Arrange
        var request = new ServiceTokenRequestDto("test-client", "wrong-secret");

        // Act
        var result = _controller.GenerateServiceToken(request);

        // Assert
        Assert.IsType<UnauthorizedObjectResult>(result);
    }

    [Fact]
    public void GenerateServiceToken_ServiceAccountDisabled_ReturnsUnauthorized()
    {
        // Arrange
        _authSettings.ServiceAccount.Enabled = false;
        var request = new ServiceTokenRequestDto("test-client", "test-secret");

        // Act
        var result = _controller.GenerateServiceToken(request);

        // Assert
        Assert.IsType<UnauthorizedObjectResult>(result);
    }

    #endregion

    #region Refresh Token Tests

    [Fact]
    public async Task RefreshToken_ValidToken_ReturnsOkWithNewTokens()
    {
        // Arrange
        var request = new RefreshTokenRequestDto("valid-refresh-token");
        var expectedResponse = new AuthResponseDto(
            AccessToken: "new-access-token",
            RefreshToken: "new-refresh-token",
            AccessTokenExpiresIn: 1800,
            RefreshTokenExpiresIn: 2592000,
            User: new UserDto(
                Id: "user-123",
                Email: "test@example.com",
                Name: "Test User",
                Role: "Administrator",
                CreatedAt: DateTime.UtcNow,
                LastLoginAt: DateTime.UtcNow,
                IsActive: true,
                LastAcknowledgedPrivacyPolicyVersion: null,
                LastAcknowledgedPrivacyPolicyAt: null
            ),
            PrivacyPolicy: null
        );

        _authServiceMock
            .Setup(x => x.RefreshTokenAsync(request.RefreshToken))
            .ReturnsAsync(expectedResponse);

        // Act
        var result = await _controller.RefreshToken(request);

        // Assert
        var okResult = Assert.IsType<ActionResult<AuthResponseDto>>(result);
        var okObjectResult = Assert.IsType<OkObjectResult>(okResult.Result);
        var response = Assert.IsType<AuthResponseDto>(okObjectResult.Value);
        Assert.Equal(expectedResponse.AccessToken, response.AccessToken);
    }

    [Fact]
    public async Task RefreshToken_UnauthorizedAccessException_ReturnsUnauthorized()
    {
        // Arrange
        var request = new RefreshTokenRequestDto("invalid-token");
        
        _authServiceMock
            .Setup(x => x.RefreshTokenAsync(request.RefreshToken))
            .ThrowsAsync(new UnauthorizedAccessException("Invalid refresh token"));

        // Act
        var result = await _controller.RefreshToken(request);

        // Assert
        var actionResult = Assert.IsType<ActionResult<AuthResponseDto>>(result);
        Assert.IsType<UnauthorizedObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task RefreshToken_GeneralException_ReturnsInternalServerError()
    {
        // Arrange
        var request = new RefreshTokenRequestDto("problematic-token");
        
        _authServiceMock
            .Setup(x => x.RefreshTokenAsync(request.RefreshToken))
            .ThrowsAsync(new Exception("Database error"));

        // Act
        var result = await _controller.RefreshToken(request);

        // Assert
        var actionResult = Assert.IsType<ActionResult<AuthResponseDto>>(result);
        var statusCodeResult = Assert.IsType<ObjectResult>(actionResult.Result);
        Assert.Equal(500, statusCodeResult.StatusCode);
    }

    #endregion

    #region Logout Tests

    [Fact]
    public async Task Logout_ValidToken_ReturnsOk()
    {
        // Arrange
        var request = new RefreshTokenRequestDto("valid-refresh-token");
        
        _authServiceMock
            .Setup(x => x.RevokeRefreshTokenAsync(request.RefreshToken))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _controller.Logout(request);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task Logout_Exception_StillReturnsOk()
    {
        // Arrange
        var request = new RefreshTokenRequestDto("any-token");
        
        _authServiceMock
            .Setup(x => x.RevokeRefreshTokenAsync(request.RefreshToken))
            .ThrowsAsync(new Exception("Token not found"));

        // Act
        var result = await _controller.Logout(request);

        // Assert - Logout should always return OK to not leak information
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    #endregion

    #region Activation Token Tests

    [Fact]
    public async Task ValidateActivationToken_ValidToken_ReturnsOk()
    {
        // Arrange
        var token = "valid-activation-token";
        var expectedValidation = new ActivationTokenValidationDto
        {
            UserId = "user-123",
            Email = "test@example.com"
        };

        _authServiceMock
            .Setup(x => x.ValidateActivationTokenAsync(token))
            .ReturnsAsync(expectedValidation);

        // Act
        var result = await _controller.ValidateActivationToken(token);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ActivationTokenValidationDto>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var validation = Assert.IsType<ActivationTokenValidationDto>(okResult.Value);
        Assert.Equal(expectedValidation.Email, validation.Email);
    }

    [Fact]
    public async Task ValidateActivationToken_BadRequest_ReturnsBadRequest()
    {
        // Arrange
        var token = "invalid-token";
        
        _authServiceMock
            .Setup(x => x.ValidateActivationTokenAsync(token))
            .ThrowsAsync(new BadRequestHttpException("Token is expired"));

        // Act
        var result = await _controller.ValidateActivationToken(token);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ActivationTokenValidationDto>>(result);
        Assert.IsType<BadRequestObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task ValidateActivationToken_NotFound_ReturnsNotFound()
    {
        // Arrange
        var token = "nonexistent-token";
        
        _authServiceMock
            .Setup(x => x.ValidateActivationTokenAsync(token))
            .ThrowsAsync(new NotFoundHttpException("Token not found"));

        // Act
        var result = await _controller.ValidateActivationToken(token);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ActivationTokenValidationDto>>(result);
        Assert.IsType<NotFoundObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task CompleteActivation_ValidRequest_ReturnsOk()
    {
        // Arrange
        var request = new ActivationCompleteRequestDto
        {
            Token = "valid-token",
            Email = "test@example.com",
            ExternalId = "google-123"
        };

        var expectedResponse = new ActivationCompleteResponseDto
        {
            UserId = "user-123",
            Email = "test@example.com",
            Message = "Activation successful",
            AccessToken = "access-token",
            RefreshToken = "refresh-token",
            AccessTokenExpiresIn = 1800,
            RefreshTokenExpiresIn = 2592000,
            User = new UserDto(
                Id: "user-123",
                Email: "test@example.com",
                Name: "Test User",
                Role: "Administrator",
                CreatedAt: DateTime.UtcNow,
                LastLoginAt: null,
                IsActive: true,
                LastAcknowledgedPrivacyPolicyVersion: null,
                LastAcknowledgedPrivacyPolicyAt: null
            )
        };

        _authServiceMock
            .Setup(x => x.CompleteActivationAsync(request))
            .ReturnsAsync(expectedResponse);

        // Act
        var result = await _controller.CompleteActivation(request);

        // Assert
        var actionResult = Assert.IsType<ActionResult<ActivationCompleteResponseDto>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var response = Assert.IsType<ActivationCompleteResponseDto>(okResult.Value);
        Assert.Equal(expectedResponse.Message, response.Message);
    }

    #endregion

    #region GetCurrentUser Tests

    [Fact]
    public async Task GetCurrentUser_ValidUser_ReturnsOk()
    {
        // Arrange
        var userId = "user-123";
        var expectedUser = new UserDto(
            Id: userId,
            Email: "test@example.com",
            Name: "Test User",
            Role: "Administrator",
            CreatedAt: DateTime.UtcNow,
            LastLoginAt: DateTime.UtcNow,
            IsActive: true,
            LastAcknowledgedPrivacyPolicyVersion: null,
            LastAcknowledgedPrivacyPolicyAt: null
        );

        // Set up controller context with user claims
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId)
        };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var claimsPrincipal = new ClaimsPrincipal(identity);
        
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        _authServiceMock
            .Setup(x => x.GetUserByIdAsync(userId))
            .ReturnsAsync(expectedUser);

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var actionResult = Assert.IsType<ActionResult<UserDto>>(result);
        var okResult = Assert.IsType<OkObjectResult>(actionResult.Result);
        var user = Assert.IsType<UserDto>(okResult.Value);
        Assert.Equal(expectedUser.Email, user.Email);
    }

    [Fact]
    public async Task GetCurrentUser_NoUserIdInToken_ReturnsUnauthorized()
    {
        // Arrange - No claims
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() }
        };

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var actionResult = Assert.IsType<ActionResult<UserDto>>(result);
        Assert.IsType<UnauthorizedObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task GetCurrentUser_UserNotFound_ReturnsNotFound()
    {
        // Arrange
        var userId = "nonexistent-user";
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId)
        };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var claimsPrincipal = new ClaimsPrincipal(identity);
        
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        _authServiceMock
            .Setup(x => x.GetUserByIdAsync(userId))
            .ReturnsAsync((UserDto?)null);

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var actionResult = Assert.IsType<ActionResult<UserDto>>(result);
        Assert.IsType<NotFoundObjectResult>(actionResult.Result);
    }

    [Fact]
    public async Task GetCurrentUser_InactiveUser_ReturnsForbidden()
    {
        // Arrange
        var userId = "inactive-user";
        var inactiveUser = new UserDto(
            Id: userId,
            Email: "inactive@example.com",
            Name: "Inactive User",
            Role: "Administrator",
            CreatedAt: DateTime.UtcNow,
            LastLoginAt: null,
            IsActive: false,
            LastAcknowledgedPrivacyPolicyVersion: null,
            LastAcknowledgedPrivacyPolicyAt: null
        );

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId)
        };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var claimsPrincipal = new ClaimsPrincipal(identity);
        
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        _authServiceMock
            .Setup(x => x.GetUserByIdAsync(userId))
            .ReturnsAsync(inactiveUser);

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var actionResult = Assert.IsType<ActionResult<UserDto>>(result);
        var statusCodeResult = Assert.IsType<ObjectResult>(actionResult.Result);
        Assert.Equal(403, statusCodeResult.StatusCode);
    }

    [Fact]
    public async Task GetCurrentUser_NoPermissionRole_ReturnsForbidden()
    {
        // Arrange
        var userId = "no-permission-user";
        var userWithNoPermission = new UserDto(
            Id: userId,
            Email: "noperm@example.com",
            Name: "No Permission User",
            Role: "NoPermission",
            CreatedAt: DateTime.UtcNow,
            LastLoginAt: null,
            IsActive: true,
            LastAcknowledgedPrivacyPolicyVersion: null,
            LastAcknowledgedPrivacyPolicyAt: null
        );

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId)
        };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var claimsPrincipal = new ClaimsPrincipal(identity);
        
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        _authServiceMock
            .Setup(x => x.GetUserByIdAsync(userId))
            .ReturnsAsync(userWithNoPermission);

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var actionResult = Assert.IsType<ActionResult<UserDto>>(result);
        var statusCodeResult = Assert.IsType<ObjectResult>(actionResult.Result);
        Assert.Equal(403, statusCodeResult.StatusCode);
    }

    #endregion

    #region RevokeAllTokens Tests

    [Fact]
    public async Task RevokeAllTokens_ValidUserId_ReturnsOk()
    {
        // Arrange
        var userId = "user-123";
        
        _authServiceMock
            .Setup(x => x.RevokeAllUserTokensAsync(userId))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _controller.RevokeAllTokens(userId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task RevokeAllTokens_Exception_ReturnsInternalServerError()
    {
        // Arrange
        var userId = "problematic-user";
        
        _authServiceMock
            .Setup(x => x.RevokeAllUserTokensAsync(userId))
            .ThrowsAsync(new Exception("Database error"));

        // Act
        var result = await _controller.RevokeAllTokens(userId);

        // Assert
        var statusCodeResult = Assert.IsType<ObjectResult>(result);
        Assert.Equal(500, statusCodeResult.StatusCode);
    }

    #endregion
}
