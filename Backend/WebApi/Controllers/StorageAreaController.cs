using Application.StorageArea;
using Application.StorageArea.Dtos;
using Domain.StorageArea;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

/// <summary>
/// Controller HTTP para operações sobre StorageAreas (endpoints REST).
/// Expõe endpoints para pesquisa, criação, obtenção por id e atualização.
/// </summary>
[Route("api/storage-areas")]
[ApiController]
public class StorageAreaController(IStorageAreaService service) : ControllerBase
{
    /// <summary>
    /// Obtém todas as StorageAreas ou pesquisa por localização/tipo quando os parâmetros são fornecidos.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<List<Domain.StorageArea.StorageArea>>> GetAllStorageAreas([FromQuery] string? location, [FromQuery] StorageAreaType? type)
    {
        if (!string.IsNullOrWhiteSpace(location) || type.HasValue)
        {
            return Ok(await service.SearchStorageAreas(location, type));
        }
        
        return Ok(await service.GetAllStorageAreas());
    }

    /// <summary>
    /// Obtém uma StorageArea pelo seu GUID.
    /// </summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Domain.StorageArea.StorageArea>> GetStorageAreaById(Guid id)
    {
        var storageArea = await service.GetStorageAreaById(id);
        return Ok(storageArea);
    }

    /// <summary>
    /// Regista uma nova StorageArea a partir de um DTO e retorna 201 com o recurso criado.
    /// </summary>
    [HttpPost]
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

    /// <summary>
    /// Actualiza uma StorageArea identificada por GUID com os dados do DTO.
    /// </summary>
    [HttpPut("{id:guid}")]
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
