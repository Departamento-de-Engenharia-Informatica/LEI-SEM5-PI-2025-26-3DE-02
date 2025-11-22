using Application.Visualization.Dtos;

namespace Application.Visualization;

/// <summary>
/// Service interface for managing 3D visualization settings
/// </summary>
public interface IVisualizationService
{
    /// <summary>
    /// Gets all visualization settings for port elements
    /// </summary>
    Task<PortVisualizationSettingsDto> GetVisualizationSettingsAsync();

    /// <summary>
    /// Gets visualization settings for a specific element category
    /// </summary>
    Task<ElementVisualizationDto?> GetElementVisualizationAsync(string category);
}

