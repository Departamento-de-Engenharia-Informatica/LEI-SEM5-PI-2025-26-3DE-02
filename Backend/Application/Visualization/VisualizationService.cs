﻿using Application.Visualization.Dtos;
using Microsoft.Extensions.Configuration;

namespace Application.Visualization;

/// <summary>
/// Service for managing 3D visualization settings from configuration
/// </summary>
public class VisualizationService : IVisualizationService
{
    private readonly IConfiguration _configuration;
    private readonly string _textureBasePath;

    public VisualizationService(IConfiguration configuration)
    {
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        
        // Try to load from separate visualization.json first, fallback to appsettings.json
        _textureBasePath = _configuration["TextureBasePath"] 
                           ?? _configuration["Visualization:TextureBasePath"] 
                           ?? "/textures";
    }

    public Task<PortVisualizationSettingsDto> GetVisualizationSettingsAsync()
    {
        var elements = new Dictionary<string, ElementVisualizationDto>();

        // Try loading from root "Elements" (visualization.json) first
        var elementsSection = _configuration.GetSection("Elements");
        
        // Fallback to "Visualization:Elements" (appsettings.json) if root doesn't exist
        if (!elementsSection.Exists() || !elementsSection.GetChildren().Any())
        {
            elementsSection = _configuration.GetSection("Visualization:Elements");
        }
        
        foreach (var categorySection in elementsSection.GetChildren())
        {
            var category = categorySection.Key;
            var elementDto = CreateElementVisualizationDto(categorySection);
            
            if (elementDto != null)
            {
                elements[category] = elementDto;
            }
        }

        var settings = new PortVisualizationSettingsDto(elements, _textureBasePath);
        return Task.FromResult(settings);
    }

    public Task<ElementVisualizationDto?> GetElementVisualizationAsync(string category)
    {
        if (string.IsNullOrWhiteSpace(category))
        {
            return Task.FromResult<ElementVisualizationDto?>(null);
        }

        // Try loading from root "Elements:{category}" (visualization.json) first
        var categorySection = _configuration.GetSection($"Elements:{category}");
        
        // Fallback to "Visualization:Elements:{category}" (appsettings.json) if not found
        if (!categorySection.Exists())
        {
            categorySection = _configuration.GetSection($"Visualization:Elements:{category}");
        }
        
        if (!categorySection.Exists())
        {
            return Task.FromResult<ElementVisualizationDto?>(null);
        }

        var elementDto = CreateElementVisualizationDto(categorySection);
        return Task.FromResult(elementDto);
    }

    private ElementVisualizationDto? CreateElementVisualizationDto(IConfigurationSection categorySection)
    {
        var description = categorySection["Description"] ?? string.Empty;
        var materialSection = categorySection.GetSection("Material");

        if (!materialSection.Exists())
        {
            return null;
        }

        var colorMap = materialSection["ColorMap"] ?? string.Empty;
        var roughnessMap = materialSection["RoughnessMap"];
        var bumpMap = materialSection["BumpMap"];
        var normalMap = materialSection["NormalMap"];
        var metalnessMap = materialSection["MetalnessMap"];
        var roughness = float.TryParse(materialSection["Roughness"], out var r) ? r : 0.5f;
        var metalness = float.TryParse(materialSection["Metalness"], out var m) ? m : 0.0f;
        var baseColor = materialSection["BaseColor"] ?? "#ffffff";

        var materialDto = new Material3DDto(
            colorMap,
            roughnessMap,
            bumpMap,
            normalMap,
            metalnessMap,
            roughness,
            metalness,
            baseColor
        );

        // Read geometry configuration if present
        GeometryConfigDto? geometryDto = null;
        var geometrySection = categorySection.GetSection("Geometry");
        if (geometrySection.Exists())
        {
            geometryDto = new GeometryConfigDto(
                positionX: float.TryParse(geometrySection["PositionX"], out var px) ? px : 0f,
                positionY: float.TryParse(geometrySection["PositionY"], out var py) ? py : 0f,
                positionZ: float.TryParse(geometrySection["PositionZ"], out var pz) ? pz : 0f,
                width: float.TryParse(geometrySection["Width"], out var w) ? w : null,
                height: float.TryParse(geometrySection["Height"], out var h) ? h : null,
                depth: float.TryParse(geometrySection["Depth"], out var d) ? d : null,
                rotationX: float.TryParse(geometrySection["RotationX"], out var rx) ? rx : 0f,
                rotationY: float.TryParse(geometrySection["RotationY"], out var ry) ? ry : 0f,
                rotationZ: float.TryParse(geometrySection["RotationZ"], out var rz) ? rz : 0f
            );
        }

        return new ElementVisualizationDto(categorySection.Key, description, materialDto, geometryDto);
    }
}

