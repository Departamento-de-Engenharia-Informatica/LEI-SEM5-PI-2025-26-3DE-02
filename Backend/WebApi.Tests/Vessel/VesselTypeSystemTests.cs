using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.Vessel.Dtos;
using Domain.Auth;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.Vessel;

[Collection("Sequential")]

public class VesselTypeSystemTests : IClassFixture<VesselTypeSystemTestsFixture>
{
    private readonly HttpClient _client;

    public VesselTypeSystemTests(VesselTypeSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    [Fact]
    public async Task CreateVesselType_CompleteHttpFlow_Returns201()
    {
        // Arrange
        var dto = new CreateVesselTypeDto(
            "Container Ship E2E",
            "Large container vessel for E2E testing",
            1000,
            10, 20, 8,
            150.0, 25.0, 12.0
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/vessel-type", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<VesselTypeResponseDto>(VesselTypeSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.Name, content.Name);
        Assert.Equal(dto.Description, content.Description);
        Assert.Equal(dto.Capacity, content.Capacity);
    }

    [Fact]
    public async Task GetVesselTypeById_AfterCreation_Returns200()
    {
        // Arrange - Create first
        var createDto = new CreateVesselTypeDto(
            "Tanker E2E",
            "Oil tanker for query testing",
            800,
            8, 18, 7,
            140.0, 23.0, 11.0
        );
        var createResponse = await _client.PostAsJsonAsync("/api/vessel-type", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<VesselTypeResponseDto>(VesselTypeSystemTestsFixture.JsonOptions);

        // Act
        var response = await _client.GetAsync($"/api/vessel-type/{created!.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content = await response.Content.ReadFromJsonAsync<VesselTypeResponseDto>(VesselTypeSystemTestsFixture.JsonOptions);
        Assert.Equal(created.Id, content?.Id);
        Assert.Equal(createDto.Name, content?.Name);
    }

    [Fact]
    public async Task UpdateVesselType_CompleteHttpFlow_Returns204()
    {
        // Arrange - Create first
        var createDto = new CreateVesselTypeDto(
            "Cargo Original",
            "Original description",
            480,
            8, 12, 5,
            100.0, 18.0, 8.0
        );
        var createResponse = await _client.PostAsJsonAsync("/api/vessel-type", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<VesselTypeResponseDto>(VesselTypeSystemTestsFixture.JsonOptions);

        var updateDto = new UpdateVesselTypeDto(
            "Cargo Updated",
            "Updated description via E2E",
            600,
            9, 13, 6,
            110.0, 19.0, 9.0
        );

        // Act
        var response = await _client.PutAsJsonAsync($"/api/vessel-type/{created!.Id}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verify update
        var getResponse = await _client.GetAsync($"/api/vessel-type/{created.Id}");
        var updated = await getResponse.Content.ReadFromJsonAsync<VesselTypeResponseDto>(VesselTypeSystemTestsFixture.JsonOptions);
        Assert.Equal(updateDto.Name, updated?.Name);
        Assert.Equal(updateDto.Description, updated?.Description);
    }

    [Fact]
    public async Task SearchVesselTypes_CompleteHttpFlow_Returns200()
    {
        // Arrange - Create multiple vessels
        await _client.PostAsJsonAsync("/api/vessel-type",
            new CreateVesselTypeDto("Container Alpha", "First container", 100, 5, 10, 4, 50.0, 10.0, 4.0));
        await _client.PostAsJsonAsync("/api/vessel-type",
            new CreateVesselTypeDto("Tanker Beta", "First tanker", 200, 6, 12, 5, 60.0, 12.0, 5.0));
        await _client.PostAsJsonAsync("/api/vessel-type",
            new CreateVesselTypeDto("Container Gamma", "Second container", 150, 5, 11, 4, 55.0, 11.0, 4.5));

        // Act
        var response = await _client.GetAsync("/api/vessel-type/search?searchTerm=container");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<VesselTypeResponseDto>>(VesselTypeSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.Contains(results, r => r.Name.Contains("Container"));
    }

    [Fact]
    public async Task GetAllVesselTypes_AfterMultipleCreations_Returns200()
    {
        // Arrange - Create vessels
        await _client.PostAsJsonAsync("/api/vessel-type",
            new CreateVesselTypeDto("Bulk Carrier", "Bulk cargo", 900, 9, 17, 7, 130.0, 22.0, 10.0));

        // Act
        var response = await _client.GetAsync("/api/vessel-type");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<VesselTypeResponseDto>>(VesselTypeSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.NotEmpty(results);
    }

    [Fact]
    public async Task CreateVesselType_WithInvalidData_Returns400()
    {
        // Arrange - Invalid capacity (negative)
        var dto = new CreateVesselTypeDto(
            "Invalid Vessel",
            "Should fail validation",
            -100, // Invalid
            10, 20, 8,
            150.0, 25.0, 12.0
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/vessel-type", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}

public class VesselTypeSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "VesselTypeTestDb"; // Fixed name for shared DB across tests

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

        // No seed data needed for VesselType - entity is self-contained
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
