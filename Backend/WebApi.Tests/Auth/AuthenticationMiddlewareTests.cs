using Application.Auth;
using Domain.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using WebApi.Middleware;

namespace WebApi.Tests.Auth;

/// <summary>
/// Testes unitários para o AuthenticationMiddleware
/// User Story 3.2.1: Authentication & Authorization using external IAM provider
/// 
/// Tests middleware behavior for authentication requirements:
/// - Unauthenticated users should be rejected
/// - Valid tokens should allow access
/// - Invalid/expired tokens should be rejected
/// </summary>
public class AuthenticationMiddlewareTests
{
    private readonly Mock<ITokenService> _tokenServiceMock;
    private readonly Mock<ILogger<AuthenticationMiddleware>> _loggerMock;
    private readonly Mock<RequestDelegate> _nextMock;
    private readonly AuthenticationMiddleware _middleware;

    public AuthenticationMiddlewareTests()
    {
        _tokenServiceMock = new Mock<ITokenService>();
        _loggerMock = new Mock<ILogger<AuthenticationMiddleware>>();
        _nextMock = new Mock<RequestDelegate>();
        _middleware = new AuthenticationMiddleware(_nextMock.Object, _loggerMock.Object);
    }

    /// <summary>
    /// Testa que requisições sem token de autenticação são rejeitadas
    /// Critério de Aceitação: Utilizadores não autenticados devem ser redirecionados para login
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithoutAuthorizationHeader_ThrowsUnauthorized()
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/some-protected-endpoint";

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(
            async () => await _middleware.InvokeAsync(context, _tokenServiceMock.Object)
        );

        // Verify next delegate was not called
        _nextMock.Verify(next => next(It.IsAny<HttpContext>()), Times.Never);
    }

    /// <summary>
    /// Testa que requisições com token válido são permitidas
    /// Critério de Aceitação: Após autenticação bem-sucedida, utilizador deve poder aceder ao sistema
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithValidToken_CallsNextDelegate()
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/some-protected-endpoint";
        context.Request.Headers.Authorization = "Bearer valid-token-12345";

        var validationResult = new TokenValidationResult
        {
            IsValid = true,
            UserId = "user-123",
            Email = "user@example.com",
            Role = Role.LogisticsOperator,
            ExpiresAt = DateTime.UtcNow.AddMinutes(30)
        };

        _tokenServiceMock
            .Setup(ts => ts.ValidateTokenAsync("valid-token-12345"))
            .ReturnsAsync(validationResult);

        // Act
        await _middleware.InvokeAsync(context, _tokenServiceMock.Object);

        // Assert
        _nextMock.Verify(next => next(context), Times.Once);
        Assert.Equal("user-123", context.Items["UserId"]);
        Assert.Equal("user@example.com", context.Items["Email"]);
        Assert.Equal("LogisticsOperator", context.Items["Role"]);
    }

    /// <summary>
    /// Testa que requisições com token inválido são rejeitadas
    /// Critério de Aceitação: Apenas tokens válidos devem ser aceites
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithInvalidToken_ThrowsUnauthorized()
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/some-protected-endpoint";
        context.Request.Headers.Authorization = "Bearer invalid-token";

        var validationResult = new TokenValidationResult
        {
            IsValid = false,
            ErrorMessage = "Token expired"
        };

        _tokenServiceMock
            .Setup(ts => ts.ValidateTokenAsync("invalid-token"))
            .ReturnsAsync(validationResult);

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(
            async () => await _middleware.InvokeAsync(context, _tokenServiceMock.Object)
        );

        _nextMock.Verify(next => next(It.IsAny<HttpContext>()), Times.Never);
    }

    /// <summary>
    /// Testa que requisições com token expirado são rejeitadas
    /// Critério de Aceitação: Tokens expirados devem ser rejeitados por segurança
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithExpiredToken_ThrowsUnauthorized()
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Headers.Authorization = "Bearer expired-token";

        var validationResult = new TokenValidationResult
        {
            IsValid = false,
            ErrorMessage = "Token has expired"
        };

        _tokenServiceMock
            .Setup(ts => ts.ValidateTokenAsync("expired-token"))
            .ReturnsAsync(validationResult);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<UnauthorizedException>(
            async () => await _middleware.InvokeAsync(context, _tokenServiceMock.Object)
        );

        Assert.Contains("expired", exception.Message, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Testa que endpoints marcados com [SkipAuthentication] não requerem autenticação
    /// Critério de Aceitação: Login e callback endpoints devem ser públicos
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithSkipAuthenticationAttribute_SkipsValidation()
    {
        // Arrange
        var context = new DefaultHttpContext();
        var endpoint = new Endpoint(
            null,
            new EndpointMetadataCollection(new SkipAuthenticationAttribute()),
            "test-endpoint"
        );
        context.SetEndpoint(endpoint);

        // Act
        await _middleware.InvokeAsync(context, _tokenServiceMock.Object);

        // Assert
        _nextMock.Verify(next => next(context), Times.Once);
        _tokenServiceMock.Verify(
            ts => ts.ValidateTokenAsync(It.IsAny<string>()),
            Times.Never
        );
    }

    /// <summary>
    /// Testa que diferentes formatos de Bearer token são suportados
    /// Critério de Aceitação: Compatibilidade com clientes HTTP padrão
    /// </summary>
    [Theory]
    [InlineData("Bearer valid-token")]
    [InlineData("bearer valid-token")]
    [InlineData("BEARER valid-token")]
    public async Task InvokeAsync_WithDifferentBearerFormats_ExtractsTokenCorrectly(string authHeader)
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Headers.Authorization = authHeader;

        var validationResult = new TokenValidationResult
        {
            IsValid = true,
            UserId = "user-123",
            Email = "user@example.com",
            Role = Role.Administrator
        };

        _tokenServiceMock
            .Setup(ts => ts.ValidateTokenAsync("valid-token"))
            .ReturnsAsync(validationResult);

        // Act
        await _middleware.InvokeAsync(context, _tokenServiceMock.Object);

        // Assert
        _nextMock.Verify(next => next(context), Times.Once);
        _tokenServiceMock.Verify(ts => ts.ValidateTokenAsync("valid-token"), Times.Once);
    }

    /// <summary>
    /// Testa que o middleware popula o HttpContext.Items com informações do utilizador
    /// Critério de Aceitação: Controllers devem ter acesso aos dados do utilizador autenticado
    /// </summary>
    [Fact]
    public async Task InvokeAsync_WithValidToken_PopulatesContextItems()
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Headers.Authorization = "Bearer valid-token";

        var validationResult = new TokenValidationResult
        {
            IsValid = true,
            UserId = "user-456",
            Email = "admin@example.com",
            Role = Role.Administrator,
            ExpiresAt = DateTime.UtcNow.AddHours(1)
        };

        _tokenServiceMock
            .Setup(ts => ts.ValidateTokenAsync("valid-token"))
            .ReturnsAsync(validationResult);

        // Act
        await _middleware.InvokeAsync(context, _tokenServiceMock.Object);

        // Assert
        Assert.Equal("user-456", context.Items["UserId"]);
        Assert.Equal("admin@example.com", context.Items["Email"]);
        Assert.Equal("Administrator", context.Items["Role"]);
    }

    /// <summary>
    /// Testa que tokens malformados são rejeitados
    /// Critério de Aceitação: Segurança - rejeitar tokens inválidos
    /// </summary>
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("InvalidFormat")]
    public async Task InvokeAsync_WithMalformedToken_ThrowsUnauthorized(string authHeader)
    {
        // Arrange
        var context = new DefaultHttpContext();
        context.Request.Headers.Authorization = authHeader;

        if (string.IsNullOrWhiteSpace(authHeader))
        {
            // Empty header should fail before token validation
            await Assert.ThrowsAsync<UnauthorizedException>(
                async () => await _middleware.InvokeAsync(context, _tokenServiceMock.Object)
            );
        }
        else
        {
            var validationResult = new TokenValidationResult
            {
                IsValid = false,
                ErrorMessage = "Invalid token format"
            };

            _tokenServiceMock
                .Setup(ts => ts.ValidateTokenAsync(It.IsAny<string>()))
                .ReturnsAsync(validationResult);

            // Act & Assert
            await Assert.ThrowsAsync<UnauthorizedException>(
                async () => await _middleware.InvokeAsync(context, _tokenServiceMock.Object)
            );
        }

        _nextMock.Verify(next => next(It.IsAny<HttpContext>()), Times.Never);
    }
}

