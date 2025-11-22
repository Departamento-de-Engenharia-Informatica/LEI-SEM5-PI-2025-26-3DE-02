using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Domain.Auth;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;


namespace WebApi.Tests.Auth;


[Trait("SUT", "Sistema")]
[Collection("Sequential")]
public class AuthenticationSystemTests : IClassFixture<AuthenticationSystemTestsFixture>
{
    private readonly HttpClient _client;
    private readonly AuthenticationSystemTestsFixture _fixture;

    public AuthenticationSystemTests(AuthenticationSystemTestsFixture fixture)
    {
        _client = fixture.Client;
        _fixture = fixture;
    }

    #region US 3.2.1 - OAuth2/OpenID Connect Integration Tests

    [Fact]
    public async Task LoginGoogle_RedirectsToExternalIAM()
    {
        // Arrange & Act
        var response = await _client.GetAsync("/api/auth/login/google", HttpCompletionOption.ResponseHeadersRead);

        // Assert
        // The endpoint should return a redirect (302) or challenge response
        Assert.True(
            response.StatusCode == HttpStatusCode.Redirect || 
            response.StatusCode == HttpStatusCode.Found ||
            response.StatusCode == HttpStatusCode.Moved ||
            response.Headers.Location != null,
            "Login endpoint should redirect to external IAM provider"
        );
    }

    [Fact]
    public async Task RefreshToken_CompleteHttpFlow_ReturnsNewTokens()
    {
        // Arrange - Create a user and generate tokens
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync("refresh.test@example.com", "Refresh Test User");

        var refreshRequest = new RefreshTokenRequestDto(refreshToken);

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/refresh", refreshRequest);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        
        var authResponse = await response.Content.ReadFromJsonAsync<AuthResponseDto>(AuthenticationSystemTestsFixture.JsonOptions);
        Assert.NotNull(authResponse);
        Assert.NotNull(authResponse.AccessToken);
        Assert.NotNull(authResponse.RefreshToken);
        Assert.True(authResponse.AccessTokenExpiresIn > 0);
        Assert.Equal("refresh.test@example.com", authResponse.User.Email);
    }


    [Fact]
    public async Task RefreshToken_InvalidToken_ReturnsUnauthorized()
    {
        // Arrange
        var invalidRequest = new RefreshTokenRequestDto("invalid-token-12345");

        // Act
        var response = await _client.PostAsJsonAsync("/api/auth/refresh", invalidRequest);

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Logout_CompleteHttpFlow_RevokesToken()
    {
        // Arrange - Create authenticated user and get access token
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync("logout.test@example.com", "Logout Test User");
        
        // Get access token to authenticate the logout request
        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>(AuthenticationSystemTestsFixture.JsonOptions);
        
        // Create authenticated client
        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");
        
        var logoutRequest = new RefreshTokenRequestDto(refreshToken);

        // Act
        var logoutResponse = await authenticatedClient.PostAsJsonAsync("/api/auth/logout", logoutRequest);

        // Assert
        Assert.Equal(HttpStatusCode.OK, logoutResponse.StatusCode);

        // Verify token is revoked - attempting to refresh should fail
        var secondRefreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto(refreshToken));
        Assert.Equal(HttpStatusCode.Unauthorized, secondRefreshResponse.StatusCode);
    }


    [Fact]
    public async Task Logout_AfterLogout_TokenCannotBeReused()
    {
        // Arrange
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync("no.reuse@example.com", "No Reuse User");
        
        // Get access token for logout
        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>(AuthenticationSystemTestsFixture.JsonOptions);
        
        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");
        
        // Act - Logout
        await authenticatedClient.PostAsJsonAsync("/api/auth/logout", new RefreshTokenRequestDto(refreshToken));

        // Try to use the revoked refresh token
        var reuseResponse = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto(refreshToken));

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, reuseResponse.StatusCode);
    }


    [Fact]
    public async Task GetCurrentUser_WithValidToken_ReturnsUserData()
    {
        // Arrange - Create authenticated user and get access token
        var (userId, refreshToken) = await _fixture.CreateAuthenticatedUserAsync("me.test@example.com", "Me Test User", Role.LogisticsOperator);
        
        // Get fresh access token
        var refreshResponse = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto(refreshToken));
        var authData = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>(AuthenticationSystemTestsFixture.JsonOptions);
        
        // Create new client with authorization header
        var authenticatedClient = _fixture.CreateClient();
        authenticatedClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {authData!.AccessToken}");

        // Act
        var response = await authenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        
        var userDto = await response.Content.ReadFromJsonAsync<UserDto>(AuthenticationSystemTestsFixture.JsonOptions);
        Assert.NotNull(userDto);
        Assert.Equal("me.test@example.com", userDto.Email);
        Assert.Equal("Me Test User", userDto.Name);
        Assert.Equal("LogisticsOperator", userDto.Role);
    }


    [Fact]
    public async Task GetCurrentUser_WithoutToken_ReturnsUnauthorized()
    {
        // Arrange
        var unauthenticatedClient = _fixture.CreateClient();

        // Act
        var response = await unauthenticatedClient.GetAsync("/api/auth/me");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }


    [Fact]
    public async Task Authentication_NoPasswordEndpoints_OnlyExternalIAM()
    {
        // Arrange
        var unauthenticatedClient = _fixture.CreateClient();
        
        // Act - Try to access non-existent password-based login endpoint
        var response = await unauthenticatedClient.PostAsJsonAsync("/api/auth/login", new { email = "test@example.com", password = "password123" });

        // Assert - Should return 404 (endpoint doesn't exist) or Unauthorized (protected)
        // because we only use external IAM (Google OAuth2)
        Assert.True(
            response.StatusCode == HttpStatusCode.NotFound || 
            response.StatusCode == HttpStatusCode.Unauthorized,
            $"Expected NotFound or Unauthorized, but got {response.StatusCode}"
        );
    }

    #endregion
}


public class AuthenticationSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "AuthenticationSystemTestDb";
    
    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        Converters = { new JsonStringEnumConverter() },
        PropertyNameCaseInsensitive = true
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            // Remove existing DbContext
            var efServicesToRemove = services
                .Where(d => d.ServiceType.Namespace != null &&
                            (d.ServiceType.Namespace.StartsWith("Microsoft.EntityFrameworkCore") ||
                             d.ServiceType == typeof(ApplicationDbContext)))
                .ToList();

            foreach (var service in efServicesToRemove)
            {
                services.Remove(service);
            }

            // Add in-memory database
            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseInMemoryDatabase(TestDbName);
            });
        });

        builder.UseEnvironment("Testing");
    }

    public async Task InitializeAsync()
    {
        Client = CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false // Important for testing redirects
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


    public async Task<(string userId, string refreshToken)> CreateAuthenticatedUserAsync(string email, string name, Role role = Role.NoPermission)
    {
        var context = _scope!.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        
        // Create user
        var user = new User(new UserId(Guid.NewGuid()), email, name, role);
        context.Users.Add(user);
        
        // Create credential
        var credential = new UserCredential(UserCredentialId.Create(), user.Id, AuthProvider.Google, $"google-{Guid.NewGuid()}");
        context.UserCredentials.Add(credential);
        
        // Create refresh token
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
}
