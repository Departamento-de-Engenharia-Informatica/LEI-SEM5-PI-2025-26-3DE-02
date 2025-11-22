namespace Application.Visualization.Dtos;

/// <summary>
/// DTO representing 3D visualization settings for a specific port element category
/// </summary>
public class ElementVisualizationDto
{
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public Material3DDto Material { get; set; } = null!;
    public GeometryConfigDto? Geometry { get; set; }

    public ElementVisualizationDto() { }

    public ElementVisualizationDto(string category, string description, Material3DDto material, GeometryConfigDto? geometry = null)
    {
        Category = category;
        Description = description;
        Material = material;
        Geometry = geometry;
    }
}

/// <summary>
/// DTO representing all 3D visualization settings for port elements
/// </summary>
public class PortVisualizationSettingsDto
{
    public Dictionary<string, ElementVisualizationDto> Elements { get; set; } = new();
    public string TextureBasePath { get; set; } = string.Empty;

    public PortVisualizationSettingsDto() { }

    public PortVisualizationSettingsDto(
        Dictionary<string, ElementVisualizationDto> elements,
        string textureBasePath)
    {
        Elements = elements;
        TextureBasePath = textureBasePath;
    }
}

