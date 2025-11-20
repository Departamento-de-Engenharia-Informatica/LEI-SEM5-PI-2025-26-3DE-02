using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.StorageArea.Dtos;
using Domain.Auth;
using Domain.StorageArea;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.StorageArea;

[Collection("Sequential")]
public class StorageAreaSystemTests : IClassFixture<StorageAreaSystemTestsFixture>
{
    private readonly HttpClient _client;
    private readonly StorageAreaSystemTestsFixture _fixture;

    public StorageAreaSystemTests(StorageAreaSystemTestsFixture fixture)
    {
        _client = fixture.Client;
        _fixture = fixture;
    }

    [Fact]
    public async Task RegisterStorageArea_CompleteHttpFlow_Returns201()
    {
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Web Yard A",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 100,
            ServesAllDocks = false,
            AssociatedDocks = new List<int> { _fixture.SeedDockAId },
            DistanceToDock = new Dictionary<int, double>()
        };

        var response = await _client.PostAsJsonAsync("/api/storage-areas", dto);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var content = await response.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.Location, content!.Location);
    }

    [Fact]
    public async Task GetStorageAreaById_AfterCreation_Returns200()
    {
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Query Web Warehouse",
            MaxCapacityTEU = 500,
            CurrentOccupancyTEU = 50,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        var createResponse = await _client.PostAsJsonAsync("/api/storage-areas", createDto);
        // Some responses may not include a JSON body for Created responses in this test host.
        // Try to read the body first; if empty, fall back to Location header to obtain the created Id.
        var created = await createResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        if (created == null && createResponse.Headers.Location != null)
        {
            var seg = createResponse.Headers.Location!.Segments.LastOrDefault();
            if (!string.IsNullOrWhiteSpace(seg))
            {
                var idStr = seg.Trim('/');
                created = new Domain.StorageArea.StorageArea(new Domain.StorageArea.StorageAreaId(idStr), createDto.Type, createDto.Location!, createDto.MaxCapacityTEU, createDto.CurrentOccupancyTEU, createDto.ServesAllDocks, createDto.AssociatedDocks?.ToList(), createDto.DistanceToDock?.ToDictionary(kv => kv.Key, kv => kv.Value));
            }
        }

    var response = await _client.GetAsync($"/api/storage-areas/{created!.Id.AsString()}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.Equal(created.Id, content?.Id);
        Assert.Equal(createDto.Location, content?.Location);
    }

    [Fact]
    public async Task UpdateStorageArea_CompleteHttpFlow_Returns200()
    {
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Original Web Yard",
            MaxCapacityTEU = 800,
            CurrentOccupancyTEU = 80,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        var createResponse = await _client.PostAsJsonAsync("/api/storage-areas", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        if (created == null && createResponse.Headers.Location != null)
        {
            var seg = createResponse.Headers.Location!.Segments.LastOrDefault();
            if (!string.IsNullOrWhiteSpace(seg))
            {
                var idStr = seg.Trim('/');
                created = new Domain.StorageArea.StorageArea(new Domain.StorageArea.StorageAreaId(idStr), createDto.Type, createDto.Location!, createDto.MaxCapacityTEU, createDto.CurrentOccupancyTEU, createDto.ServesAllDocks, createDto.AssociatedDocks?.ToList(), createDto.DistanceToDock?.ToDictionary(kv => kv.Key, kv => kv.Value));
            }
        }

        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Updated Web Warehouse",
            MaxCapacityTEU = 900,
            CurrentOccupancyTEU = 90,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

    var response = await _client.PutAsJsonAsync($"/api/storage-areas/{created!.Id.AsString()}", updateDto);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Verify update
    var getResponse = await _client.GetAsync($"/api/storage-areas/{created.Id.AsString()}");
        var updated = await getResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.Equal(updateDto.Location, updated?.Location);
        Assert.Equal(updateDto.MaxCapacityTEU, updated?.MaxCapacityTEU);
    }

    [Fact]
    public async Task SearchStorageAreas_ByLocation_Returns200()
    {
        // Create multiple storage areas
        await _client.PostAsJsonAsync("/api/storage-areas", new CreateStorageAreaDto { Type = StorageAreaType.YARD, Location = "Search Area Alpha", MaxCapacityTEU = 200, CurrentOccupancyTEU = 10, ServesAllDocks = true });
        await _client.PostAsJsonAsync("/api/storage-areas", new CreateStorageAreaDto { Type = StorageAreaType.YARD, Location = "Search Area Beta", MaxCapacityTEU = 200, CurrentOccupancyTEU = 20, ServesAllDocks = true });

        var response = await _client.GetAsync("/api/storage-areas?location=Search");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<Domain.StorageArea.StorageArea>>(StorageAreaSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.Contains(results, r => r.Location.Contains("Search", StringComparison.OrdinalIgnoreCase));
    }
}

public class StorageAreaSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "StorageAreaWebApiTestDb";

    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        Converters = { new JsonStringEnumConverter() },
        PropertyNameCaseInsensitive = true
    };

    public int SeedDockAId { get; private set; }
    public int SeedDockBId { get; private set; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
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

            services.AddDbContext<ApplicationDbContext>(options => { options.UseInMemoryDatabase(TestDbName); });
            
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

        // Seed a couple of docks to satisfy validation in StorageAreaService
        var dock1 = new Domain.Dock.Dock("Dock A", new Domain.Dock.DockLocation("T1", "B1", 0, 0, 0), 100.0, 10.0, 8.0, 2, new List<Domain.Vessel.VesselType>());
        var dock2 = new Domain.Dock.Dock("Dock B", new Domain.Dock.DockLocation("T2", "B2", 0, 0, 0), 120.0, 12.0, 9.0, 3, new List<Domain.Vessel.VesselType>());
        context.Docks.Add(dock1);
        context.Docks.Add(dock2);
        await context.SaveChangesAsync();

        SeedDockAId = dock1.Id;
        SeedDockBId = dock2.Id;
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
