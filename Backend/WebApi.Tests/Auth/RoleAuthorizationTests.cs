using System.Net;
using System.Net.Http.Json;
using Application.Auth;
using Domain.Auth;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace WebApi.Tests.Auth;

/// <summary>
/// Testes para autorização baseada em roles
/// User Story 3.2.2: Automatic role loading after authentication
/// 
/// Tests for role-based authorization functionality
/// Ensures users can only access features permitted by their assigned role
/// </summary>
[Collection("Sequential")]
public class RoleAuthorizationTests : IClassFixture<RoleAuthorizationTestsFixture>
{
    private readonly HttpClient _client;
    private readonly RoleAuthorizationTestsFixture _fixture;

    public RoleAuthorizationTests(RoleAuthorizationTestsFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.Client;
    }

    #region US 3.2.2 - Role Loading and Authorization Tests

    /// <summary>
    /// Testa que após login, o sistema carrega automaticamente o role do utilizador
    /// Critério de Aceitação: Após login IAM, SPA deve chamar endpoint para obter role atribuído
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_AfterAuthentication_ReturnsUserWithRole()
    {
        // Arrange - Create user with specific role
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "logistics@example.com",
            "Logistics Operator",
            Role.LogisticsOperator
        );

        // Get access token
        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        Assert.Equal(HttpStatusCode.OK, refreshResponse.StatusCode);
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();

        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");

        // Act - Call /me endpoint to get user with role
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<UserDto>();
        Assert.NotNull(user);
        Assert.Equal("logistics@example.com", user.Email);
        Assert.Equal("LogisticsOperator", user.Role);
        Assert.True(user.IsActive);
    }

    /// <summary>
    /// Testa que utilizador com role NoPermission tem acesso negado
    /// Critério de Aceitação: Se utilizador não tem role atribuído, acesso deve ser negado com mensagem apropriada
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_WithNoPermissionRole_ReturnsForbiddenWithMessage()
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "nopermission@example.com",
            "No Permission User",
            Role.NoPermission
        );

        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();

        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var content = await response.Content.ReadAsStringAsync();
        Assert.Contains("No role assigned", content);
    }

    /// <summary>
    /// Testa que utilizador inativo tem acesso negado
    /// Critério de Aceitação: Se utilizador está inativo, acesso deve ser negado com mensagem apropriada
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_InactiveUser_ReturnsForbiddenWithMessage()
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "inactive@example.com",
            "Inactive User",
            Role.Administrator,
            isActive: true
        );

        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();
        
        // Deactivate user after getting token
        await _fixture.DeactivateUserAsync(userId);

        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var content = await response.Content.ReadAsStringAsync();
        Assert.Contains("inactive", content, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Testa que diferentes roles são corretamente retornados
    /// Critério de Aceitação: Sistema deve retornar o role correto para cada utilizador
    /// </summary>
    [Theory]
    [InlineData("Administrator", Role.Administrator)]
    [InlineData("PortAuthorityOfficer", Role.PortAuthorityOfficer)]
    [InlineData("ShippingAgent", Role.ShippingAgent)]
    [InlineData("LogisticsOperator", Role.LogisticsOperator)]
    public async Task GetCurrentUser_WithDifferentRoles_ReturnsCorrectRole(string expectedRole, Role role)
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            $"{expectedRole.ToLower()}@example.com",
            $"Test {expectedRole}",
            role
        );

        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();

        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<UserDto>();
        Assert.NotNull(user);
        Assert.Equal(expectedRole, user.Role);
    }

    /// <summary>
    /// Testa que token sem autenticação não consegue aceder ao endpoint
    /// Critério de Aceitação: Apenas utilizadores autenticados podem aceder
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_WithoutAuthentication_ReturnsUnauthorized()
    {
        // Arrange - Client without authorization header
        var unauthenticatedClient = _fixture.CreateClient();

        // Act
        var response = await unauthenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    /// <summary>
    /// Testa que após refresh token, o role continua disponível
    /// Critério de Aceitação: Role deve persistir após renovação de token
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_AfterTokenRefresh_StillReturnsRole()
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "persistent@example.com",
            "Persistent User",
            Role.Administrator
        );

        // First refresh
        var firstRefresh = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        var firstAuth = await firstRefresh.Content.ReadFromJsonAsync<AuthResponseDto>();

        // Second refresh with new token
        var secondRefresh = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(firstAuth!.RefreshToken));
        var secondAuth = await secondRefresh.Content.ReadFromJsonAsync<AuthResponseDto>();

        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {secondAuth!.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<UserDto>();
        Assert.NotNull(user);
        Assert.Equal("Administrator", user.Role);
    }

    /// <summary>
    /// Testa que role é incluído na resposta de autenticação inicial
    /// Critério de Aceitação: Role deve ser retornado imediatamente após login
    /// </summary>
    [Fact]
    public async Task RefreshToken_ReturnsAuthResponseWithUserRole()
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "rolecheck@example.com",
            "Role Check User",
            Role.ShippingAgent
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var authResponse = await response.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(authResponse);
        Assert.NotNull(authResponse.User);
        Assert.Equal("ShippingAgent", authResponse.User.Role);
        Assert.Equal("rolecheck@example.com", authResponse.User.Email);
    }

    /// <summary>
    /// Testa que utilizador com NoPermission não consegue aceder mesmo com token válido
    /// Critério de Aceitação: NoPermission deve bloquear acesso mesmo com autenticação válida
    /// </summary>
    [Fact]
    public async Task GetCurrentUser_NoPermissionWithValidToken_StillDeniesAccess()
    {
        // Arrange - Create user with NoPermission
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync(
            "blocked@example.com",
            "Blocked User",
            Role.NoPermission
        );

        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", 
            new RefreshTokenRequestDto(refreshToken));
        
        // Verify refresh works
        Assert.Equal(HttpStatusCode.OK, refreshResponse.StatusCode);
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(authData);
        
        // Token is valid but role should block access
        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert - Even with valid token, NoPermission blocks access
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    #endregion
}

/// <summary>
/// Fixture para testes de autorização por role
/// </summary>
public class RoleAuthorizationTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private readonly string _databaseName = $"RoleAuthTestDb_{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((_, configurationBuilder) =>
        {
            var pairs = new List<KeyValuePair<string, string?>>
            {
                new("Authentication:Jwt:SecretKey", "port-management-super-secret-jwt-key-minimum-32-characters-long-2024"),
                new("Authentication:Jwt:Issuer", "port-management-api"),
                new("Authentication:Jwt:Audience", "port-management-api"),
                new("Authentication:Jwt:ExpirationMinutes", "30"),
                new("Authentication:Jwt:RefreshTokenExpirationDays", "30"),
                new("Authentication:Google:ClientId", "test-google-client-id"),
                new("Authentication:Google:ClientSecret", "test-google-client-secret"),
                new("Authentication:ServiceAccount:Enabled", "false"),
                new("Authentication:ServiceAccount:ClientId", "service-client-id"),
                new("Authentication:ServiceAccount:ClientSecret", "service-client-secret"),
                new("Authentication:ServiceAccount:UserId", Guid.NewGuid().ToString()),
                new("Authentication:ServiceAccount:Email", "service@test.local"),
                new("Authentication:ServiceAccount:Role", "Administrator"),
                new("AppUrls:FrontendUrl", "http://localhost:5173")
            };
            configurationBuilder.AddInMemoryCollection(pairs);
        });

        builder.ConfigureTestServices(services =>
        {
            var efServicesToRemove = services
                .Where(d => d.ServiceType.Namespace != null &&
                            (d.ServiceType.Namespace.StartsWith("Microsoft.EntityFrameworkCore") ||
                             d.ServiceType == typeof(ApplicationDbContext)))
                .ToList();

            foreach (var service in efServicesToRemove)
            {
                services.Remove(service);
            }

            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseInMemoryDatabase(_databaseName);
            });
        });

        builder.UseEnvironment("Testing");
    }

    public async Task InitializeAsync()
    {
        Client = CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        _scope = Services.CreateScope();
        var context = _scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureCreatedAsync();
    }

    public new async Task DisposeAsync()
    {
        if (_scope != null)
        {
            var context = _scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            await context.Database.EnsureDeletedAsync();
            _scope.Dispose();
        }
        Client.Dispose();
        await base.DisposeAsync();
    }

    public async Task<(string userId, string refreshToken)> CreateAuthenticatedUserAsync(
        string email,
        string name,
        Role role,
        bool isActive = true)
    {
        var context = _scope!.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        
        var user = new User(new UserId(Guid.NewGuid()), email, name, role);
        if (!isActive)
        {
            user.Deactivate();
        }
        context.Users.Add(user);
        
        var credential = new UserCredential(
            UserCredentialId.Create(),
            user.Id,
            AuthProvider.Google,
            $"google-{Guid.NewGuid()}"
        );
        context.UserCredentials.Add(credential);
        
        var tokenService = _scope.ServiceProvider.GetRequiredService<ITokenService>();
        var refreshTokenString = tokenService.GenerateRefreshToken();
        var refreshToken = new RefreshToken(
            RefreshTokenId.Create(),
            user.Id,
            refreshTokenString,
            DateTime.UtcNow.AddDays(30)
        );
        context.RefreshTokens.Add(refreshToken);
        
        await context.SaveChangesAsync();
        
        return (user.Id.AsString(), refreshTokenString);
    }

    public async Task DeactivateUserAsync(string userId)
    {
        var context = _scope!.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var user = await context.Users.FirstOrDefaultAsync(u => u.Id.AsString() == userId);
        if (user != null)
        {
            user.Deactivate();
            await context.SaveChangesAsync();
        }
    }
}

