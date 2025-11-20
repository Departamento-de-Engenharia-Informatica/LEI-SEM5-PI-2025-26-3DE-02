using System.Net;
using System.Net.Http.Json;
using Application.Auth;
using Application.Staff.Dtos;
using Domain.Auth;
using Domain.Staff;
using Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.Staff;

/// <summary>
/// Testes de integração para o endpoint de Qualifications usando TestServer.
/// Black-box integration tests using WebApplicationFactory and in-memory database.
/// </summary>
public class QualificationSystemTests : IClassFixture<QualificationSystemTestsFixture>
{
    private readonly HttpClient _client;
    private readonly QualificationSystemTestsFixture _fixture;

    public QualificationSystemTests(QualificationSystemTestsFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.CreateClient();
        _client.DefaultRequestHeaders.Add("Authorization", "Bearer test-token");
    }

    [Fact]
    public async Task CreateQualification_ValidDto_ReturnsCreated()
    {
        // Arrange
        var dto = new CreateQualificationDto("CRANE_SYS", "Crane Operator System Test");

        // Act
        var response = await _client.PostAsJsonAsync("/api/qualifications", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.NotNull(response.Headers.Location);
    }

    [Fact]
    public async Task CreateQualification_DuplicateCode_ReturnsConflict()
    {
        // Arrange
        var dto = new CreateQualificationDto("DUP_SYS", "First");
        await _client.PostAsJsonAsync("/api/qualifications", dto);

        var duplicateDto = new CreateQualificationDto("DUP_SYS", "Second");

        // Act
        var response = await _client.PostAsJsonAsync("/api/qualifications", duplicateDto);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CreateQualification_InvalidDto_ReturnsBadRequest()
    {
        // Arrange - empty code
        var dto = new CreateQualificationDto("", "Name");

        // Act
        var response = await _client.PostAsJsonAsync("/api/qualifications", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateQualification_ValidDto_ReturnsOk()
    {
        // Arrange - Create qualification first
        var createDto = new CreateQualificationDto("UPDATE_SYS", "Original Name");
        var createResponse = await _client.PostAsJsonAsync("/api/qualifications", createDto);
        var location = createResponse.Headers.Location!.ToString();
        var idStr = location.Split('/').Last();
        var id = Guid.Parse(idStr);

        var updateDto = new UpdateQualificationDto(id, "UPDATE_SYS_NEW", "Updated Name");

        // Act
        var response = await _client.PutAsJsonAsync($"/api/qualifications/{id}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<Qualification>();
        Assert.NotNull(updated);
        Assert.Equal("UPDATE_SYS_NEW", updated.Code);
        Assert.Equal("Updated Name", updated.Name);
    }

    [Fact]
    public async Task UpdateQualification_NonExistent_ReturnsNotFound()
    {
        // Arrange
        var id = Guid.NewGuid();
        var dto = new UpdateQualificationDto(id, "CODE", "Name");

        // Act
        var response = await _client.PutAsJsonAsync($"/api/qualifications/{id}", dto);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateQualification_IdMismatch_ReturnsBadRequest()
    {
        // Arrange
        var urlId = Guid.NewGuid();
        var dtoId = Guid.NewGuid();
        var dto = new UpdateQualificationDto(dtoId, "CODE", "Name");

        // Act
        var response = await _client.PutAsJsonAsync($"/api/qualifications/{urlId}", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateQualification_DuplicateCode_ReturnsConflict()
    {
        // Arrange - Create two qualifications
        var dto1 = new CreateQualificationDto("FIRST_SYS", "First");
        await _client.PostAsJsonAsync("/api/qualifications", dto1);

        var createResponse2 = await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("SECOND_SYS", "Second"));
        var location2 = createResponse2.Headers.Location!.ToString();
        var id2 = Guid.Parse(location2.Split('/').Last());

        // Try to update second to have first's code
        var updateDto = new UpdateQualificationDto(id2, "FIRST_SYS", "Updated");

        // Act
        var response = await _client.PutAsJsonAsync($"/api/qualifications/{id2}", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task GetById_Exists_ReturnsOk()
    {
        // Arrange
        var createDto = new CreateQualificationDto("GET_SYS", "Get By Id Test");
        var createResponse = await _client.PostAsJsonAsync("/api/qualifications", createDto);
        var location = createResponse.Headers.Location!.ToString();
        var id = Guid.Parse(location.Split('/').Last());

        // Act
        var response = await _client.GetAsync($"/api/qualifications/{id}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var qualification = await response.Content.ReadFromJsonAsync<Qualification>();
        Assert.NotNull(qualification);
        Assert.Equal("GET_SYS", qualification.Code);
    }

    [Fact]
    public async Task GetById_NotFound_ReturnsNotFound()
    {
        // Act
        var response = await _client.GetAsync($"/api/qualifications/{Guid.NewGuid()}");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Search_ByCode_ReturnsMatchingQualifications()
    {
        // Arrange
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("SEARCH_A", "Search A"));
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("SEARCH_B", "Search B"));
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("OTHER", "Other"));

        // Act
        var response = await _client.GetAsync("/api/qualifications?code=SEARCH");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<Qualification>>();
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.All(results, q => Assert.Contains("SEARCH", q.Code));
    }

    [Fact]
    public async Task Search_ByName_ReturnsMatchingQualifications()
    {
        // Arrange
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("CODE_X", "Heavy Machinery"));
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("CODE_Y", "Light Machinery"));

        // Act
        var response = await _client.GetAsync("/api/qualifications?name=Machinery");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<Qualification>>();
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.All(results, q => Assert.Contains("Machinery", q.Name));
    }

    [Fact]
    public async Task Search_NoFilters_ReturnsAll()
    {
        // Arrange
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("ALL_A", "All A"));
        await _client.PostAsJsonAsync("/api/qualifications", new CreateQualificationDto("ALL_B", "All B"));

        // Act
        var response = await _client.GetAsync("/api/qualifications");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<Qualification>>();
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
    }
}

public class QualificationSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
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

            services.AddDbContext<ApplicationDbContext>(options => { options.UseInMemoryDatabase("QualificationSystemTestsDb"); });
            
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
        using var scope = Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureCreatedAsync();
    }

    public new async Task DisposeAsync()
    {
        using var scope = Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureDeletedAsync();
        await base.DisposeAsync();
    }
}
