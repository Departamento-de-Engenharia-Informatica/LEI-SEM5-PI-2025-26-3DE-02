using System.Net;
using System.Net.Http.Json;
using Application.StorageArea.Dtos;
using Domain.Common;
using Domain.StorageArea;
using Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace WebApi.Tests.StorageArea;

[Collection("Sequential")]
public class StorageAreaSystemNegativeTests : IClassFixture<StorageAreaSystemTestsFixture>
{
    private readonly HttpClient _client;
    private readonly StorageAreaSystemTestsFixture _fixture;

    public StorageAreaSystemNegativeTests(StorageAreaSystemTestsFixture fixture)
    {
        _client = fixture.Client;
        _fixture = fixture;
    }

    [Fact]
    public async Task RegisterStorageArea_WithNonExistentDock_ReturnsBadRequest()
    {
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Invalid Docks Zone",
            MaxCapacityTEU = 100,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = false,
            AssociatedDocks = new List<int> { 9999 },
            DistanceToDock = new Dictionary<int, double>()
        };

        var response = await _client.PostAsJsonAsync("/api/storage-areas", dto);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateStorageArea_OccupancyExceedsMax_ReturnsBadRequest()
    {
        // Create an area with small capacity via service
        var createDto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Small Zone",
            MaxCapacityTEU = 50,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

    var createResponse = await _client.PostAsJsonAsync("/api/storage-areas", createDto);
    var created = await createResponse.Content.ReadFromJsonAsync<Domain.StorageArea.StorageArea>(StorageAreaSystemTestsFixture.JsonOptions);

    var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Small Zone Updated",
            MaxCapacityTEU = 50,
            CurrentOccupancyTEU = 100, // exceeds max
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

    var response = await _client.PutAsJsonAsync($"/api/storage-areas/{created!.Id.AsString()}", updateDto);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateStorageArea_NotFound_ReturnsNotFound()
    {
        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Does Not Exist",
            MaxCapacityTEU = 100,
            CurrentOccupancyTEU = 10,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        var response = await _client.PutAsJsonAsync($"/api/storage-areas/{Guid.NewGuid()}", updateDto);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
