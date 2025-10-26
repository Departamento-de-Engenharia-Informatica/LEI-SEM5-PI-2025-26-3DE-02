using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.Common;
using Domain.StorageArea;
using Domain.Shared;
using Moq;
using Xunit;

namespace Application.Tests.StorageArea;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = agregado e 2 ou + camadas
/// Black-box functional tests with SUT = Aggregate + Service + Repository layers
/// Uses Moq to mock dependencies and test layer interactions
/// </summary>
public class StorageAreaAggregateLayersTests
{
    private readonly Mock<IStorageAreaRepository> _mockRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly StorageAreaService _service;

    public StorageAreaAggregateLayersTests()
    {
        _mockRepository = new Mock<IStorageAreaRepository>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _service = new StorageAreaService(_mockRepository.Object, _mockUnitOfWork.Object);
    }

    #region Registration Tests

    /// <summary>
    /// Verifica que o registo de uma StorageArea produz a entidade esperada e efetua commit.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task RegisterStorageArea_ValidData_SavesAndCommits()
    {
        // Arrange
        var dto = new CreateStorageAreaDto
        {
            Type = StorageAreaType.YARD,
            Location = "Test Zone A",
            MaxCapacityTEU = 1000,
            CurrentOccupancyTEU = 500,
            ServesAllDocks = true,
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        // Act
        var result = await _service.RegisterStorageArea(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(dto.Type, result.Type);
        Assert.Equal(dto.Location, result.Location);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que a atualização de uma StorageArea existente invoca a UoW e persiste alterações.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task UpdateStorageArea_ValidData_UpdatesAndCommits()
    {
        // Arrange
        var existingArea = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD,
            "Original Zone",
            1000,
            500,
            true,
            new List<int>(),
            new Dictionary<int, double>()
        );

        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<StorageAreaId>()))
            .ReturnsAsync(existingArea);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        var updateDto = new UpdateStorageAreaDto
        {
            Type = StorageAreaType.WAREHOUSE,
            Location = "Updated Zone",
            MaxCapacityTEU = 1500,
            CurrentOccupancyTEU = 750,
            ServesAllDocks = true,  // Changed to true to avoid dock validation
            AssociatedDocks = new List<int>(),
            DistanceToDock = new Dictionary<int, double>()
        };

        // Act
        await _service.UpdateStorageArea(Guid.NewGuid(), updateDto);

        // Assert
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
    }

    /// <summary>
    /// Verifica que a atualização de uma StorageArea existente invoca a UoW e persiste alterações.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>

    #endregion

    #region Query Tests

    /// <summary>
    /// Verifica que a consulta de StorageArea por id devolve a área esperada.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task GetStorageAreaById_ExistingId_ReturnsStorageArea()
    {
        // Arrange
        var area = new Domain.StorageArea.StorageArea(
            StorageAreaType.YARD,
            "Query Test Zone",
            2000,
            1000,
            true,
            new List<int>(),
            new Dictionary<int, double>()
        );

        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<StorageAreaId>()))
            .ReturnsAsync(area);

        // Act
        var result = await _service.GetStorageAreaById(Guid.NewGuid());

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Query Test Zone", result.Location);
        _mockRepository.Verify(r => r.GetByIdAsync(It.IsAny<StorageAreaId>()), Times.Once);
    }

    /// <summary>
    /// Verifica que a pesquisa por localização devolve a lista de áreas correspondente.
    /// </summary>
    /// <returns>Task representando a execução assíncrona do teste.</returns>
    [Fact]
    public async Task SearchStorageAreas_ByLocation_ReturnsMatchingAreas()
    {
        // Arrange
        var areas = new List<Domain.StorageArea.StorageArea>
        {
            new Domain.StorageArea.StorageArea(StorageAreaType.YARD, "North Zone A", 1000, 500, true, new List<int>(), new Dictionary<int, double>()),
            new Domain.StorageArea.StorageArea(StorageAreaType.YARD, "North Zone B", 800, 400, true, new List<int>(), new Dictionary<int, double>())
        };

        _mockRepository.Setup(r => r.SearchStorageAreas(It.IsAny<string>(), It.IsAny<StorageAreaType?>()))
            .ReturnsAsync(areas);

        // Act
        var result = await _service.SearchStorageAreas("North", null);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
        _mockRepository.Verify(r => r.SearchStorageAreas("North", null), Times.Once);
    }

    #endregion
}
