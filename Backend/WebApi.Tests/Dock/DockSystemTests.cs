using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.Dock.Dtos;
using Domain.Auth;
using Domain.Vessel;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.Dock;

[Collection("Sequential")]

public class DockSystemTests : IClassFixture<DockSystemTestsFixture>
{
    private readonly HttpClient _client;

    public DockSystemTests(DockSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    #region Registration Tests

    [Fact]
    public async Task POST_RegisterDock_ValidData_Returns201Created()
    {
        // Arrange
        var dto = new CreateDockDto
        {
            Name = "E2E Test Dock 1",
            Terminal = "E2E Terminal A",
            Berth = "E2E Berth 1",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/dock", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<DockDto>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.Name, content.Name);
        Assert.Equal(dto.Length, content.Length);
        Assert.Contains("/api/dock/", response.Headers.Location?.ToString());
    }

    [Fact]
    public async Task POST_RegisterDock_WithVesselTypes_Returns201Created()
    {
        // Arrange
        var dto = new CreateDockDto
        {
            Name = "E2E Dock with Vessels",
            Terminal = "E2E Terminal B",
            Berth = "E2E Berth 2",
            X = 150.0,
            Y = 250.0,
            Z = 15.0,
            Length = 200.0,
            Depth = 40.0,
            MaxDraft = 18.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int> { 1 } // From seeded data
        };

        var response = await _client.PostAsJsonAsync("/api/dock", dto);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<DockDto>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Single(content.AllowedVesselTypeIds);
    }

    [Fact]
    public async Task POST_RegisterDock_DuplicateName_Returns409Conflict()
    {
        // Arrange
        var dto1 = new CreateDockDto
        {
            Name = "E2E Duplicate Dock",
            Terminal = "E2E Terminal C",
            Berth = "E2E Berth 3",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };

        var dto2 = new CreateDockDto
        {
            Name = "E2E Duplicate Dock", // Same name
            Terminal = "E2E Terminal D",
            Berth = "E2E Berth 4",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        };

        await _client.PostAsJsonAsync("/api/dock", dto1);

        // Act
        var response = await _client.PostAsJsonAsync("/api/dock", dto2);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    #endregion

    #region Update Tests

    [Fact]
    public async Task PUT_UpdateDock_ValidData_Returns200Ok()
    {
        // Arrange - Register first
        var registerDto = new CreateDockDto
        {
            Name = "E2E Original Dock",
            Terminal = "E2E Terminal E",
            Berth = "E2E Berth 5",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };
        var registerResponse = await _client.PostAsJsonAsync("/api/dock", registerDto);
        
        // Extract ID from Location header
        var locationHeader = registerResponse.Headers.Location?.ToString();
        var id = int.Parse(locationHeader!.Split('/').Last());

        var updateDto = new UpdateDockDto(
            Name: "E2E Updated Dock",
            Terminal: "E2E Terminal F",
            Berth: "E2E Berth 6",
            Length: 180.0,
            Depth: 30.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        // Act
        var response = await _client.PutAsJsonAsync($"/api/dock/{id}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<DockDto>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(updated);
        Assert.Equal("E2E Updated Dock", updated.Name);
        Assert.Equal(180.0, updated.Length);
    }

    [Fact]
    public async Task PUT_UpdateDock_NonExistentId_Returns404NotFound()
    {
        // Arrange
        var updateDto = new UpdateDockDto(
            Name: "E2E Non-existent Dock",
            Terminal: "E2E Terminal G",
            Berth: "E2E Berth 7",
            Length: 180.0,
            Depth: 30.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 150.0,
            Y: 250.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        // Act
        var response = await _client.PutAsJsonAsync("/api/dock/99999", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task PUT_UpdateDock_DuplicateName_Returns409Conflict()
    {
        // Arrange - Register two docks
        var dock1 = new CreateDockDto
        {
            Name = "E2E Existing Dock",
            Terminal = "E2E Terminal H",
            Berth = "E2E Berth 8",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };
        await _client.PostAsJsonAsync("/api/dock", dock1);

        var dock2 = new CreateDockDto
        {
            Name = "E2E Another Dock",
            Terminal = "E2E Terminal I",
            Berth = "E2E Berth 9",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        };
        var response2 = await _client.PostAsJsonAsync("/api/dock", dock2);
        
        // Extract ID from Location header
        var locationHeader2 = response2.Headers.Location?.ToString();
        var id2 = int.Parse(locationHeader2!.Split('/').Last());

        // Try to update dock2 with dock1's name
        var updateDto = new UpdateDockDto(
            Name: "E2E Existing Dock", // Duplicate name
            Terminal: "E2E Terminal I",
            Berth: "E2E Berth 9",
            Length: 180.0,
            Depth: 30.0,
            MaxDraft: 14.0,
            NumberOfSTSCranes: 4,
            X: 200.0,
            Y: 300.0,
            Z: 15.0,
            Rotation: 0.0,
            AllowedVesselTypeIds: new List<int>()
        );

        // Act
        var response = await _client.PutAsJsonAsync($"/api/dock/{id2}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    #endregion

    #region Query Tests

    [Fact]
    public async Task GET_GetAllDocks_Returns200WithList()
    {
        // Act
        var response = await _client.GetAsync("/api/dock");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<List<DockDto>>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.NotEmpty(content);
    }

    [Fact]
    public async Task GET_GetDockById_ExistingId_Returns200()
    {
        // Arrange - Register a dock
        var registerDto = new CreateDockDto
        {
            Name = "E2E Get By ID Dock",
            Terminal = "E2E Terminal J",
            Berth = "E2E Berth 10",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        };
        var registerResponse = await _client.PostAsJsonAsync("/api/dock", registerDto);
        
        // Extract ID from Location header instead of response body
        var locationHeader = registerResponse.Headers.Location?.ToString();
        var id = int.Parse(locationHeader!.Split('/').Last());

        // Act
        var response = await _client.GetAsync($"/api/dock/{id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<DockDto>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal("E2E Get By ID Dock", content.Name);
    }

    [Fact]
    public async Task GET_GetDockById_NonExistentId_Returns404()
    {
        // Act
        var response = await _client.GetAsync("/api/dock/99999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GET_SearchDocks_ByName_ReturnsMatchingDocks()
    {
        // Arrange - Register docks with specific names
        await _client.PostAsJsonAsync("/api/dock", new CreateDockDto
        {
            Name = "E2E Search North A",
            Terminal = "E2E Terminal K",
            Berth = "E2E Berth 11",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 150.0,
            Depth = 25.0,
            MaxDraft = 12.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int>()
        });

        await _client.PostAsJsonAsync("/api/dock", new CreateDockDto
        {
            Name = "E2E Search North B",
            Terminal = "E2E Terminal L",
            Berth = "E2E Berth 12",
            X = 200.0,
            Y = 300.0,
            Z = 15.0,
            Length = 180.0,
            Depth = 30.0,
            MaxDraft = 14.0,
            NumberOfSTSCranes = 4,
            AllowedVesselTypeIds = new List<int>()
        });

        // Act
        var response = await _client.GetAsync("/api/dock/search?nameOrLocation=North");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<List<DockDto>>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.True(content.Count >= 2);
        Assert.All(content, d => Assert.Contains("North", d.Name + d.Terminal));
    }

    [Fact]
    public async Task GET_SearchDocks_ByVesselType_ReturnsCompatibleDocks()
    {
        // Arrange - Register a dock with vessel type - we'll use ID 1 which should be the seeded vessel type
        await _client.PostAsJsonAsync("/api/dock", new CreateDockDto
        {
            Name = "E2E Container Specific Dock",
            Terminal = "E2E Terminal M",
            Berth = "E2E Berth 13",
            X = 100.0,
            Y = 200.0,
            Z = 10.0,
            Length = 200.0,
            Depth = 40.0,
            MaxDraft = 18.0,
            NumberOfSTSCranes = 3,
            AllowedVesselTypeIds = new List<int> { 1 } // Container Ship (seeded)
        });

        // Act
        var response = await _client.GetAsync("/api/dock/search?vesselTypeId=1");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<List<DockDto>>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.NotEmpty(content);
        // Check that all returned docks have the vessel type ID 1
        Assert.All(content, d => Assert.Contains(1, d.AllowedVesselTypeIds));
    }

    [Fact]
    public async Task GET_SearchDocks_EmptyQuery_ReturnsAllDocks()
    {
        // Act
        var response = await _client.GetAsync("/api/dock/search");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<List<DockDto>>(DockSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.NotEmpty(content);
    }

    #endregion
}

public class DockSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "DockTestDb";
    private static readonly InMemoryDatabaseRoot DatabaseRoot = new();

    // JSON options matching the API configuration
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

            // Add InMemoryDatabase with fixed name and shared root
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

        // Ensure database is deleted and recreated
        await context.Database.EnsureDeletedAsync();
        await context.Database.EnsureCreatedAsync();

        // Seed vessel types for testing
        var vesselType = new VesselType(
            "Container Ship",
            "Standard container vessel",
            100,
            new VesselDimensions(10, 5, 2),
            new VesselMeasurements(100, 20, 9)
        );
        context.VesselTypes.Add(vesselType);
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
