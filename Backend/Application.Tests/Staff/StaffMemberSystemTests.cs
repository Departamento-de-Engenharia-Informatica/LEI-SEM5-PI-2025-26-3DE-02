using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.Staff.Dtos;
using Domain.Auth;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace Application.Tests.Staff;

[Collection("Sequential")]
/// <summary>
/// Testes funcionais de caixa opaca com SUT = sistema (isolamento do exterior)
/// Black-box functional E2E tests with SUT = System (isolated from external dependencies)
/// Tests the complete API stack: HTTP → Controller → Service → Repository → Database
/// Uses WebApplicationFactory to host the API in-process with in-memory database
/// </summary>
public class StaffMemberSystemTests : IClassFixture<StaffMemberSystemTestsFixture>
{
    private readonly HttpClient _client;

    public StaffMemberSystemTests(StaffMemberSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    /// <summary>
    /// Testa o fluxo HTTP completo para registar um StaffMember através do endpoint
    /// e valida que o status 201 (Created) é retornado assim como o body com o Id.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task RegisterStaffMember_CompleteHttpFlow_Returns201()
    {
        // Arrange
        var dto = new CreateStaffMemberDto(
            "SM-E2E-001",
            "John Doe",
            "john.doe.e2e@example.com",
            "+351234567890",
            new List<string> { "CRANE_OPERATOR" },
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/StaffMember", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.Id, content.Id);
    }

    /// <summary>
    /// Regista um StaffMember e em seguida executa a chamada PUT de atualização
    /// validando que o endpoint retorna 200 (OK).
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task UpdateStaffMember_CompleteHttpFlow_Returns200()
    {
        // Arrange - Register first
        var registerId = "SM-E2E-UPDATE-001";
        var registerDto = new CreateStaffMemberDto(
            registerId,
            "Original Name",
            "original@example.com",
            "+351222222222",
            new List<string>(),
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );
        await _client.PostAsJsonAsync("/api/StaffMember", registerDto);

        var updateDto = new UpdateStaffMemberDto(
            "Updated Name",
            "updated@example.com",
            "+351333333333",
            new List<string>(),
            new List<DayOfWeek> { DayOfWeek.Tuesday },
            new TimeSpan(9, 0, 0),
            new TimeSpan(18, 0, 0)
        );

        // Act
        var response = await _client.PutAsJsonAsync($"/api/StaffMember/{registerId}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    /// <summary>
    /// Regista um StaffMember e executa o PATCH para desativação, verificando retorno 200.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task DeactivateStaffMember_CompleteHttpFlow_Returns200()
    {
        // Arrange - Register first
        var registerId = "SM-E2E-DEACTIVATE-001";
        var registerDto = new CreateStaffMemberDto(
            registerId,
            "Active User",
            "active@example.com",
            "+351555555555",
            new List<string>(),
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );
        await _client.PostAsJsonAsync("/api/StaffMember", registerDto);

        // Act
        var response = await _client.PatchAsync($"/api/StaffMember/{registerId}/deactivate", null);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    /// <summary>
    /// Regista um StaffMember e valida que a consulta por Id ao endpoint devolve 200 e o corpo correto.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task GetStaffMemberById_AfterRegistration_Returns200()
    {
        // Arrange
        var id = "SM-E2E-QUERY-001";
        var registerDto = new CreateStaffMemberDto(
            id,
            "Query User",
            "query@example.com",
            "+351999999991",
            new List<string>(),
            new List<DayOfWeek> { DayOfWeek.Monday },
            new TimeSpan(8, 0, 0),
            new TimeSpan(17, 0, 0)
        );
        await _client.PostAsJsonAsync("/api/StaffMember", registerDto);

        // Act
        var response = await _client.GetAsync($"/api/StaffMember/{id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.Equal(id, content?.Id);
    }

}

public class StaffMemberSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "StaffMemberTestDb"; // Fixed name instead of GUID
    
    // JSON options matching the API configuration (uses string enum converter)
    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        Converters = { new JsonStringEnumConverter() },
        PropertyNameCaseInsensitive = true
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            // Remove all EF Core related service registrations
            var efServicesToRemove = services
                .Where(d => d.ServiceType.Namespace != null && 
                           (d.ServiceType.Namespace.StartsWith("Microsoft.EntityFrameworkCore") ||
                            d.ServiceType == typeof(ApplicationDbContext)))
                .ToList();
            
            foreach (var service in efServicesToRemove)
            {
                services.Remove(service);
            }

            // Add InMemoryDatabase with fixed name so all requests share the same DB
            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseInMemoryDatabase(TestDbName);
            });
            
            // Remove existing ITokenService registration
            var tokenServiceDescriptor = services.FirstOrDefault(d => d.ServiceType == typeof(ITokenService));
            if (tokenServiceDescriptor != null)
            {
                services.Remove(tokenServiceDescriptor);
            }
            
            // Mock ITokenService to bypass authentication
            var mockTokenService = new Mock<ITokenService>();
            mockTokenService
                .Setup(x => x.ValidateTokenAsync(It.IsAny<string>()))
                .ReturnsAsync(new TokenValidationResult
                {
                    IsValid = true,
                    UserId = Guid.NewGuid().ToString(),
                    Email = "test@example.com",
                    Role = Role.Administrator
                });
            
            services.AddSingleton(mockTokenService.Object);
        });
    }

    public async Task InitializeAsync()
    {
        Client = CreateClient();
        
        // Add Authorization header to bypass authentication middleware
        Client.DefaultRequestHeaders.Add("Authorization", "Bearer test-token");
        
        _scope = Services.CreateScope();
        
        var context = _scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureCreatedAsync();

        // Seed qualifications
        var qualifications = new[]
        {
            new Domain.Staff.Qualification("CRANE_OPERATOR", "Crane Operator Certification"),
            new Domain.Staff.Qualification("FORKLIFT_DRIVER", "Forklift Driver License")
        };

        foreach (var qualification in qualifications)
        {
            context.Qualifications.Add(qualification);
        }
        await context.SaveChangesAsync();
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
}
