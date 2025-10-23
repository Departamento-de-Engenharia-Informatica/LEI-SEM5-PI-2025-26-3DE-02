using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.StorageArea;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

[Route("api/storage-areas")]
[ApiController]
public class StorageAreaController(IStorageAreaService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<Domain.StorageArea.StorageArea>>> GetAllStorageAreas([FromQuery] string? location, [FromQuery] StorageAreaType? type)
    {
        if (!string.IsNullOrWhiteSpace(location) || type.HasValue)
        {
            return Ok(await service.SearchStorageAreas(location, type));
        }
        
        return Ok(await service.GetAllStorageAreas());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Domain.StorageArea.StorageArea>> GetStorageAreaById(Guid id)
    {
        var storageArea = await service.GetStorageAreaById(id);
        return Ok(storageArea);
    }

    [HttpPost]
    public async Task<ActionResult<Domain.StorageArea.StorageArea>> RegisterStorageArea([FromBody] CreateStorageAreaDto dto)
    {
        var storageArea = await service.RegisterStorageArea(dto);
        // supply id as string (GUID) so the route constraint {id:guid} matches
        return CreatedAtAction(nameof(GetStorageAreaById), new { id = storageArea.Id.AsString() }, storageArea);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateStorageArea(Guid id, [FromBody] UpdateStorageAreaDto dto)
    {
        await service.UpdateStorageArea(id, dto);
        return Ok(new { message = "Storage area updated successfully" });
    }
}
