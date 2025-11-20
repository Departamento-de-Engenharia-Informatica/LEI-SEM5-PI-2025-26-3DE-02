using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.StorageArea.Dtos;
using Domain.Auth;
using Domain.Dock;
using Domain.StorageArea;
using Domain.Vessel;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace Application.Tests.StorageArea;

[Collection("Sequential")]
/// <summary>
/// Testes funcionais de caixa opaca com SUT = sistema (isolamento do exterior)
/// Black-box functional E2E tests with SUT = System (isolated from external dependencies)
/// Tests the complete API stack: HTTP → Controller → Service → Repository → Database
/// Uses WebApplicationFactory to host the API in-process with in-memory database
/// </summary>
public class StorageAreaSystemTests : IClassFixture<StorageAreaSystemTestsFixture>
{
    private readonly HttpClient _client;

    public StorageAreaSystemTests(StorageAreaSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    /// <summary>
    /// Testa o endpoint de criação de StorageArea quando ServesAllDocks=true e valida o 201.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task RegisterStorageArea_ServesAllDocks_Returns201()
    {
        // Arrange
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "E2E Yard Zone A",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/storage-areas", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.Location, content.Location);
    }

    /// <summary>
    /// Regista uma StorageArea via HTTP e efetua PUT de atualização, validando retorno 200.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task UpdateStorageArea_CompleteHttpFlow_Returns200()
    {
        // Arrange - Register first
        var registerDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Original E2E Zone",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };
        var registerResponse = await _client.PostAsJsonAsync("/api/storage-areas", registerDto);
        var registered = await registerResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.NotNull(registered);

        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Updated E2E Zone",
            MaxCapacityTEU = 1500,
            CurrentOccupancyTEU = 750,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        // Act
        var response = await _client.PutAsJsonAsync($"/api/storage-areas/{registered.Id.Value}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    /// <summary>
    /// Regista via HTTP e consulta por Id validando retorno 200 e valores esperados.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task GetStorageAreaById_AfterRegistration_Returns200()
    {
        // Arrange
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Query E2E Zone",
            MaxCapacityTEU = 2000,
            CurrentOccupancyTEU = 1000,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };
        var registerResponse = await _client.PostAsJsonAsync("/api/storage-areas", dto);
        var registered = await registerResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);

        // Act
        var response = await _client.GetAsync($"/api/storage-areas/{registered!.Id.Value}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.Equal("Query E2E Zone", content?.Location);
    }

    /// <summary>
    /// Insere duas StorageAreas via HTTP e valida que a pesquisa por localização retorna ambas.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task SearchStorageAreas_ByLocation_ReturnsMatchingAreas()
    {
        // Arrange
        await _client.PostAsJsonAsync("/api/storage-areas", new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "E2E North Zone A",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        });

        await _client.PostAsJsonAsync("/api/storage-areas", new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "E2E North Zone B",
            MaxCapacityTEU = 800,
            CurrentOccupancyTEU = 400,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        });

        // Act
        var response = await _client.GetAsync("/api/storage-areas?location=North");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<List<Domain.StorageArea.StorageArea>>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.True(content.Count >= 2);
    }

    }
public class StorageAreaSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "StorageAreaTestDb"; // Fixed name instead of GUID
    private static readonly InMemoryDatabaseRoot DatabaseRoot = new(); // Shared root for all contexts
    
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

            // Add InMemoryDatabase with fixed name and shared root so all requests share the same DB
            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseInMemoryDatabase(TestDbName, DatabaseRoot);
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
        
        // Ensure database is deleted and recreated to pick up configuration changes
        await context.Database.EnsureDeletedAsync();
        await context.Database.EnsureCreatedAsync();

        // Seed docks
        var docks = new[]
        {
            new Domain.Dock.Dock("E2E Dock 1", new DockLocation("Terminal A", "Berth 1", 0.0, 0.0, 0.0), 100.0, 10.0, 8.0, 2, new List<VesselType>()),
            new Domain.Dock.Dock("E2E Dock 2", new DockLocation("Terminal A", "Berth 2", 100.0, 0.0, 0.0), 120.0, 12.0, 9.0, 3, new List<VesselType>()),
            new Domain.Dock.Dock("E2E Dock 3", new DockLocation("Terminal B", "Berth 1", 200.0, 0.0, 0.0), 150.0, 15.0, 10.0, 4, new List<VesselType>())
        };

        foreach (var dock in docks)
        {
            context.Docks.Add(dock);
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
