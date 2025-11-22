using Application.Visualization;
using Application.Visualization.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers;

/// <summary>
/// Controller for managing 3D visualization settings
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class VisualizationController : ControllerBase
{
    private readonly IVisualizationService _visualizationService;

    public VisualizationController(IVisualizationService visualizationService)
    {
        _visualizationService = visualizationService ?? throw new ArgumentNullException(nameof(visualizationService));
    }

    /// <summary>
    /// Gets all 3D visualization settings for port elements
    /// </summary>
    /// <returns>Complete visualization settings including textures and materials</returns>
    [HttpGet("settings")]
    [ProducesResponseType(typeof(PortVisualizationSettingsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PortVisualizationSettingsDto>> GetVisualizationSettings()
    {
        var settings = await _visualizationService.GetVisualizationSettingsAsync();
        return Ok(settings);
    }

    /// <summary>
    /// Gets visualization settings for a specific element category
    /// </summary>
    /// <param name="category">Element category (e.g., vessels, docks, storage-areas, cranes)</param>
    /// <returns>Visualization settings for the specified category</returns>
    [HttpGet("settings/{category}")]
    [ProducesResponseType(typeof(ElementVisualizationDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ElementVisualizationDto>> GetElementVisualization(string category)
    {
        var element = await _visualizationService.GetElementVisualizationAsync(category);
        
        if (element == null)
        {
            return NotFound($"Visualization settings for category '{category}' not found.");
        }

        return Ok(element);
    }
}

