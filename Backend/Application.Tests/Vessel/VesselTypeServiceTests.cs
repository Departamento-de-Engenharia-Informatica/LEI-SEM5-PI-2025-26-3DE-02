using Application.Vessel;

using Domain.Shared;
using Domain.Vessel;
using Domain.Common;
using Moq;
using Application.Vessel.Dtos;
using Xunit;

namespace Application.Tests.Vessel;

public class VesselTypeServiceTests
{
    private readonly Mock<IVesselTypeRepository> _mockRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly VesselTypeService _service;
    
    public VesselTypeServiceTests()
    {
        _mockRepository = new Mock<IVesselTypeRepository>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _service = new VesselTypeService(_mockRepository.Object, _mockUnitOfWork.Object);
    }

    [Fact]
    public async Task RegisterVesselType_ValidData_SavesAndCommits()
    {
        var dto = new CreateVesselTypeDto(
            "Container Ship",
            "CNS-001",
            1000,
            10,
            10,
            10,
            50,
            20,
            9
        );

        _mockRepository.Setup(r => r.VesselTypeExists(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(false);

        _mockRepository.Setup(r => r.AddAsync(It.IsAny<VesselType>()))
            .Callback<VesselType>(vt =>
            {
                var idProp = vt.GetType().GetProperty("Id");
                if (idProp != null && idProp.CanWrite)
                {
                    idProp.SetValue(vt, new VesselTypeId(1));
                }
                else
                {
                    var backingField = vt.GetType().GetField("<Id>k__BackingField",
                        System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
                    backingField?.SetValue(vt, new VesselTypeId(1));
                }
            });
    
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);
        
        var result = await _service.RegisterVesselType(dto);
        
        _mockRepository.Verify(r => r.AddAsync(It.IsAny<VesselType>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
        Assert.NotNull(result);
        Assert.Equal(dto.Name, result.Name);
        Assert.Equal(dto.Description, result.Description);
        Assert.Equal(dto.Capacity, result.Capacity);
        Assert.Equal(dto.MaxNumberOfRows, result.MaxNumberOfRows);
        Assert.Equal(dto.MaxNumberOfBays, result.MaxNumberOfBays);
        Assert.Equal(dto.MaxNumberOfTiers, result.MaxNumberOfTiers);
        Assert.Equal(dto.Length, result.Length);
        Assert.Equal(dto.Beam, result.Beam);
        Assert.Equal(dto.Draft, result.Draft);
    }

    [Fact]
    public async Task RegisterVesselType_DuplicateNameAndDescription_ThrowsException()
    {
        var dto = new CreateVesselTypeDto(
            "Container Ship",
            "CNS-001",
            1000,
            10,
            10,
            10,
            50,
            20,
            9
        );

        _mockRepository.Setup(r => r.VesselTypeExists(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.RegisterVesselType(dto));

        _mockRepository.Verify(r => r.AddAsync(It.IsAny<VesselType>()), Times.Never);
        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }
    
    [Fact]
    public async Task GetVesselTypes_ReturnsEmptyList_WhenNoVesselTypes()
    {
        _mockRepository.Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<VesselType>());

        var result = await _service.GetVesselTypes();

        Assert.NotNull(result);
        Assert.Empty(result);
    }
    
    [Fact]
    public async Task GetVesselTypes_ReturnsList_WhenVesselTypesExist()
    {
        var vesselTypes = new List<VesselType>
        {
            CreateVesselTypeWithId(1, "Type A", "Desc A"),
            CreateVesselTypeWithId(2, "Type B", "Desc B")
        };

        _mockRepository.Setup(r => r.GetAllAsync()).ReturnsAsync(vesselTypes);

        var result = await _service.GetVesselTypes();

        Assert.Equal(2, result.Count);
        Assert.Equal("Type A", result[0].Name);
        Assert.Equal("Type B", result[1].Name);
    }
    
    [Fact]
    public async Task GetVesselTypeById_ReturnsDto_WhenExists()
    {
        var vesselType = CreateVesselTypeWithId(1, "Type A", "Desc A");
        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(vesselType);

        var result = await _service.GetVesselTypeById(new VesselTypeId(1));

        Assert.NotNull(result);
        Assert.Equal("Type A", result.Name);
        Assert.Equal("Desc A", result.Description);
    }
    
    [Fact]
    public async Task GetVesselTypeById_ThrowsException_WhenNotFound()
    {
        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync((VesselType?)null);

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.GetVesselTypeById(new VesselTypeId(999)));
    }
    
    [Fact]
    public async Task SearchVesselTypes_ReturnsMatchingResults()
    {
        var vesselTypes = new List<VesselType>
        {
            CreateVesselTypeWithId(1, "Container", "Large container ship")
        };

        _mockRepository.Setup(r => r.SearchVesselTypes(It.IsAny<string>()))
            .ReturnsAsync(vesselTypes);

        var result = await _service.SearchVesselTypes("Container");

        Assert.Single(result);
        Assert.Equal("Container", result[0].Name);
    }
    
    [Fact]
    public async Task UpdateVesselType_ValidData_UpdatesAndCommits()
    {
        var existingVesselType = CreateVesselTypeWithId(1, "Old Name", "Old Desc");
        var updateDto = new UpdateVesselTypeDto(
            "New Name",
            "New Desc",
            2000,
            15,
            15,
            15,
            60,
            25,
            12
        );
        
        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(existingVesselType);
        _mockRepository.Setup(r => r.VesselTypeExists(It.IsAny<VesselTypeId>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(false);
        _mockUnitOfWork.Setup(u => u.CommitAsync()).ReturnsAsync(1);

        var result = await _service.UpdateVesselType(new VesselTypeId(1), updateDto);

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Once);
        Assert.NotNull(result);
        Assert.Equal(updateDto.Name, result.Name);
        Assert.Equal(updateDto.Description, result.Description);
    }
    
    [Fact]
    public async Task UpdateVesselType_NonExistentId_ThrowsException()
    {
        var updateDto = new UpdateVesselTypeDto("Name", "Desc", 1000, 10, 10, 10, 50, 20, 9);

        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync((VesselType?)null);

        await Assert.ThrowsAsync<NotFoundHttpException>(async () =>
            await _service.UpdateVesselType(new VesselTypeId(999), updateDto));

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }
    
    [Fact]
    public async Task UpdateVesselType_DuplicateNameOrDescription_ThrowsException()
    {
        var existingVesselType = CreateVesselTypeWithId(1, "Name", "Desc");
        var updateDto = new UpdateVesselTypeDto("Duplicate", "Desc", 1000, 10, 10, 10, 50, 20, 9);

        _mockRepository.Setup(r => r.GetByIdAsync(It.IsAny<VesselTypeId>()))
            .ReturnsAsync(existingVesselType);
        _mockRepository.Setup(r => r.VesselTypeExists(It.IsAny<VesselTypeId>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictHttpException>(async () =>
            await _service.UpdateVesselType(new VesselTypeId(1), updateDto));

        _mockUnitOfWork.Verify(u => u.CommitAsync(), Times.Never);
    }

    private static VesselType CreateVesselTypeWithId(int id, string name, string description)
    {
        var vesselType = new VesselType(
            name,
            description,
            1000,
            new VesselDimensions(10, 10, 10),
            new VesselMeasurements(100, 30, 10)
        );

        var idProp = vesselType.GetType().GetProperty("Id");
        if (idProp != null && idProp.CanWrite)
        {
            idProp.SetValue(vesselType, new VesselTypeId(id));
        }
        else
        {
            var backingField = vesselType.GetType().GetField("<Id>k__BackingField",
                System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
            backingField?.SetValue(vesselType, new VesselTypeId(id));
        }

        return vesselType;
    }
}