using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Application.Auth;
using Application.Staff.Dtos;
using Domain.Auth;
using Domain.Staff;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Moq;

namespace WebApi.Tests.Staff;

[Collection("Sequential")]
public class StaffMemberSystemTests : IClassFixture<StaffMemberSystemTestsFixture>
{
    private readonly HttpClient _client;

    public StaffMemberSystemTests(StaffMemberSystemTestsFixture fixture)
    {
        _client = fixture.Client;
    }

    [Fact]
    public async Task RegisterStaffMember_CompleteHttpFlow_Returns201()
    {
        var dto = new CreateStaffMemberDto(
            Id: "SM-WEB-001",
            ShortName: "Web Lifecycle",
            Email: "web.user@example.com",
            Phone: "+351700000001",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Monday },
            StartHour: new TimeSpan(8, 0, 0),
            EndHour: new TimeSpan(17, 0, 0)
        );

        var response = await _client.PostAsJsonAsync("/api/staffmember", dto);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var content = await response.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.NotNull(content);
        Assert.Equal(dto.ShortName, content!.ShortName);
        Assert.Contains("CRANE_OPERATOR", content.Qualifications);
    }

    [Fact]
    public async Task GetStaffMemberById_AfterCreation_Returns200()
    {
        var createDto = new CreateStaffMemberDto(
            Id: "SM-WEB-002",
            ShortName: "Query Web",
            Email: "query.web@example.com",
            Phone: "+351700000002",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Tuesday },
            StartHour: new TimeSpan(9, 0, 0),
            EndHour: new TimeSpan(18, 0, 0)
        );

        var createResponse = await _client.PostAsJsonAsync("/api/staffmember", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);

        var response = await _client.GetAsync($"/api/staffmember/{created!.Id}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.Equal(created.Id, content?.Id);
        Assert.Equal(createDto.ShortName, content?.ShortName);
    }

    [Fact]
    public async Task UpdateStaffMember_CompleteHttpFlow_Returns200()
    {
        var createDto = new CreateStaffMemberDto(
            Id: "SM-WEB-003",
            ShortName: "Original Web",
            Email: "orig.web@example.com",
            Phone: "+351700000003",
            Qualifications: new List<string> { "CRANE_OPERATOR" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Wednesday },
            StartHour: new TimeSpan(8, 30, 0),
            EndHour: new TimeSpan(16, 30, 0)
        );

        var createResponse = await _client.PostAsJsonAsync("/api/staffmember", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);

        var updateDto = new UpdateStaffMemberDto(
            ShortName: "Updated Web",
            Email: "updated.web@example.com",
            Phone: "+351700000010",
            Qualifications: new List<string> { "FORKLIFT_DRIVER" },
            DaysOfWeek: new List<DayOfWeek> { DayOfWeek.Thursday },
            StartHour: new TimeSpan(10, 0, 0),
            EndHour: new TimeSpan(19, 0, 0)
        );

        var response = await _client.PutAsJsonAsync($"/api/staffmember/{created!.Id}", updateDto);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Verify update
        var getResponse = await _client.GetAsync($"/api/staffmember/{created.Id}");
        var updated = await getResponse.Content.ReadFromJsonAsync<StaffMemberResponseDto>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.Equal(updateDto.ShortName, updated?.ShortName);
        Assert.Contains("FORKLIFT_DRIVER", updated?.Qualifications);
    }

    [Fact]
    public async Task SearchStaffMembers_ByName_Returns200()
    {
        // Create multiple staff members
        await _client.PostAsJsonAsync("/api/staffmember", new CreateStaffMemberDto("SM-WEB-101", "Search Alpha", "a@example.com", "+351700000101", new List<string>{"CRANE_OPERATOR"}, new List<DayOfWeek>{DayOfWeek.Monday}, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));
        await _client.PostAsJsonAsync("/api/staffmember", new CreateStaffMemberDto("SM-WEB-102", "Search Beta", "b@example.com", "+351700000102", new List<string>{"CRANE_OPERATOR"}, new List<DayOfWeek>{DayOfWeek.Monday}, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));
        await _client.PostAsJsonAsync("/api/staffmember", new CreateStaffMemberDto("SM-WEB-103", "Container Gamma", "c@example.com", "+351700000103", new List<string>{"CRANE_OPERATOR"}, new List<DayOfWeek>{DayOfWeek.Monday}, new TimeSpan(8,0,0), new TimeSpan(17,0,0)));

        var response = await _client.GetAsync("/api/staffmember?name=Search");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var results = await response.Content.ReadFromJsonAsync<List<StaffMemberResponseDto>>(StaffMemberSystemTestsFixture.JsonOptions);
        Assert.NotNull(results);
        Assert.True(results.Count >= 2);
        Assert.Contains(results, r => r.ShortName.Contains("Search", StringComparison.OrdinalIgnoreCase));
    }
}

public class StaffMemberSystemTestsFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public HttpClient Client { get; private set; } = null!;
    private IServiceScope? _scope;
    private const string TestDbName = "StaffMemberWebApiTestDb";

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

        // Seed Qualifications required by tests
        var q1 = new Qualification("CRANE_OPERATOR", "Crane Operator Certification");
        var q2 = new Qualification("FORKLIFT_DRIVER", "Forklift Driver License");
        context.Qualifications.Add(q1);
        context.Qualifications.Add(q2);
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
