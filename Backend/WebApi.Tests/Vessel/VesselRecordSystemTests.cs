using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.Vessel.Dtos;
using Domain.Auth;
using Domain.Vessel;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.Vessel;

[Collection("Sequential")]
public class VesselRecordSystemTests : IClassFixture<VesselRecordSystemTestsFixture>
{
    private readonly HttpClient _client;

    public VesselRecordSystemTests(VesselRecordSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    [Fact]
    public async Task RegisterVesselRecord_CompleteHttpFlow_Returns201()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            123456,
            "Test Vessel",
            1,
            "Owner Corp",
            "Operator Inc",
            120.0,
            20.0,
            8.0
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/vessel-record", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var content =
            await response.Content.ReadFromJsonAsync<VesselRecordDto>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal("IMO 1234567", content.ImoNumber);
        Assert.Equal(dto.Name, content.Name);
        Assert.Equal(dto.VesselOwner, content.VesselOwner);
        Assert.Equal(dto.VesselOperator, content.VesselOperator);
    }

    [Fact]
    public async Task GetVesselRecordByImo_AfterCreation_Returns200()
    {
        // Arrange - Create first
        var createDto = new CreateVesselRecordDto(
            234567,
            "Query Test Vessel",
            1,
            "Test Owner",
            "Test Operator",
            100.0,
            18.0,
            7.0
        );
        var createResponse = await _client.PostAsJsonAsync("/api/vessel-record", createDto);
        var created =
            await createResponse.Content.ReadFromJsonAsync<VesselRecordDto>(VesselRecordSystemTestsFixture.JsonOptions);

        // Act
        var response = await _client.GetAsync($"/api/vessel-record/{created!.ImoNumber}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var content =
            await response.Content.ReadFromJsonAsync<VesselRecordDto>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.Equal(created.ImoNumber, content?.ImoNumber);
        Assert.Equal(createDto.Name, content?.Name);
    }

    [Fact]
    public async Task UpdateVesselRecord_CompleteHttpFlow_Returns204()
    {
        // Arrange - Create first
        var createDto = new CreateVesselRecordDto(
            345678,
            "Original Vessel",
            1,
            "Original Owner",
            "Original Operator",
            110.0,
            19.0,
            8.5
        );
        var createResponse = await _client.PostAsJsonAsync("/api/vessel-record", createDto);
        var created =
            await createResponse.Content.ReadFromJsonAsync<VesselRecordDto>(VesselRecordSystemTestsFixture.JsonOptions);

        var updateDto = new UpdateVesselRecordDto(
            "Updated Vessel",
            1,
            "Updated Owner",
            "Updated Operator",
            115.0,
            20.0,
            9.0
        );

        // Act
        var response = await _client.PutAsJsonAsync($"/api/vessel-record/{created!.ImoNumber}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Verify update
        var getResponse = await _client.GetAsync($"/api/vessel-record/{created.ImoNumber}");
        var updated =
            await getResponse.Content.ReadFromJsonAsync<VesselRecordDto>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.Equal(updateDto.Name, updated?.Name);
        Assert.Equal(updateDto.VesselOwner, updated?.VesselOwner);
        Assert.Equal(updateDto.VesselOperator, updated?.VesselOperator);
    }

    [Fact]
    public async Task SearchVesselRecords_ByName_Returns200()
    {
        // Arrange - Create multiple vessels
        await _client.PostAsJsonAsync("/api/vessel-record",
            new CreateVesselRecordDto(456789, "Container Alpha", 1, "Owner A", "Operator A", 90.0, 15.0, 6.0));
        await _client.PostAsJsonAsync("/api/vessel-record",
            new CreateVesselRecordDto(567890, "Tanker Beta", 1, "Owner B", "Operator B", 95.0, 16.0, 6.5));
        await _client.PostAsJsonAsync("/api/vessel-record",
            new CreateVesselRecordDto(678901, "Container Gamma", 1, "Owner C", "Operator C", 92.0, 15.5, 6.2));

        // Act
        var response = await _client.GetAsync("/api/vessel-record/search?imoOrNameOrOperator=container");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results =
            await response.Content.ReadFromJsonAsync<List<VesselRecordDto>>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.Contains(results, r => r.Name.Contains("Container", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task SearchVesselRecords_ByOperator_Returns200()
    {
        // Arrange
        await _client.PostAsJsonAsync("/api/vessel-record",
            new CreateVesselRecordDto(789012, "Vessel X", 1, "Owner X", "Special Operator", 88.0, 14.0, 5.5));

        // Act
        var response = await _client.GetAsync("/api/vessel-record/search?imoOrNameOrOperator=special");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results =
            await response.Content.ReadFromJsonAsync<List<VesselRecordDto>>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.Contains(results, r => r.VesselOperator.Contains("Special", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task GetAllVesselRecords_AfterMultipleCreations_Returns200()
    {
        // Arrange - Create vessels
        await _client.PostAsJsonAsync("/api/vessel-record",
            new CreateVesselRecordDto(890123, "Bulk Carrier", 1, "Bulk Owner", "Bulk Operator", 130.0, 22.0, 10.0));

        // Act
        var response = await _client.GetAsync("/api/vessel-record");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results =
            await response.Content.ReadFromJsonAsync<List<VesselRecordDto>>(VesselRecordSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.NotEmpty(results);
    }

    [Fact]
    public async Task RegisterVesselRecord_WithDuplicateImo_Returns409()
    {
        // Arrange
        var dto = new CreateVesselRecordDto(
            901234,
            "Duplicate Test",
            1,
            "Owner",
            "Operator",
            100.0,
            18.0,
            7.0
        );
        await _client.PostAsJsonAsync("/api/vessel-record", dto);

        // Act - Try to create with same IMO
        var response = await _client.PostAsJsonAsync("/api/vessel-record", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task RegisterVesselRecord_WithInvalidMeasurements_Returns409()
    {
        // Arrange - Length higher than allowed for the vessel type
        var dto = new CreateVesselRecordDto(
            112233,
            "Invalid Vessel",
            1,
            "Owner",
            "Operator",
            300.0,
            60.0,
            7.0
        );

        // Act
        var response = await _client.PostAsJsonAsync("/api/vessel-record", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }
}

public class VesselRecordSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "VesselRecordTestDb";

    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        Converters = { new JsonStringEnumConverter() },
        PropertyNameCaseInsensitive = true
    };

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

        // Seed VesselType for testing VesselRecords
        var vesselType = new VesselType(
            "Test Container Ship",
            "Test vessel type for E2E",
            1000,
            new VesselDimensions(10, 20, 8),
            new VesselMeasurements(200.0, 30.0, 14.0)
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