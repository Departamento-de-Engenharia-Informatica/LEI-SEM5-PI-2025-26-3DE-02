using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.StorageArea;
using Microsoft.AspNetCore.Mvc;
using WebApi.Filters;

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
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<ActionResult<Domain.StorageArea.StorageArea>> RegisterStorageArea([FromBody] CreateStorageAreaDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            var storageArea = await service.RegisterStorageArea(dto);
            // supply id as string (GUID) so the route constraint {id:guid} matches
            return CreatedAtAction(nameof(GetStorageAreaById), new { id = storageArea.Id.AsString() }, storageArea);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (Domain.Common.BadRequestHttpException bre)
        {
            return BadRequest(new { error = bre.Message });
        }
    }


    [HttpPut("{id:guid}")]
    [AuthorizeRole("Administrator", "PortAuthorityOfficer")]
    public async Task<IActionResult> UpdateStorageArea(Guid id, [FromBody] UpdateStorageAreaDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            await service.UpdateStorageArea(id, dto);
            return Ok(new { message = "Storage area updated successfully" });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (Domain.Common.BadRequestHttpException bre)
        {
            return BadRequest(new { error = bre.Message });
        }
    }
}
