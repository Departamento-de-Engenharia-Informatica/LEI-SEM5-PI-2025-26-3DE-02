namespace Application.Visualization.Dtos;

/// <summary>
/// DTO for 3D material properties used in rendering
/// </summary>
public class Material3DDto
{
    public string ColorMap { get; set; } = string.Empty;
    public string? RoughnessMap { get; set; }
    public string? BumpMap { get; set; }
    public string? NormalMap { get; set; }
    public string? MetalnessMap { get; set; }
    public float Roughness { get; set; } = 0.5f;
    public float Metalness { get; set; } = 0.0f;
    public string BaseColor { get; set; } = "#ffffff";

    public Material3DDto() { }

    public Material3DDto(
        string colorMap,
        string? roughnessMap = null,
        string? bumpMap = null,
        string? normalMap = null,
        string? metalnessMap = null,
        float roughness = 0.5f,
        float metalness = 0.0f,
        string baseColor = "#ffffff")
    {
        ColorMap = colorMap;
        RoughnessMap = roughnessMap;
        BumpMap = bumpMap;
        NormalMap = normalMap;
        MetalnessMap = metalnessMap;
        Roughness = roughness;
        Metalness = metalness;
        BaseColor = baseColor;
    }
}


