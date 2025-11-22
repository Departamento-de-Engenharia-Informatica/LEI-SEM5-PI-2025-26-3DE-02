namespace Domain.Shared;

/// <summary>
/// Represents 3D material properties for rendering port elements
/// </summary>
public class Material3D
{
    public string ColorMap { get; private set; } = string.Empty;
    public string? RoughnessMap { get; private set; }
    public string? BumpMap { get; private set; }
    public string? NormalMap { get; private set; }
    public string? MetalnessMap { get; private set; }
    public float Roughness { get; private set; } = 0.5f;
    public float Metalness { get; private set; } = 0.0f;
    public string BaseColor { get; private set; } = "#ffffff";
    
    private Material3D() { }

    public Material3D(
        string colorMap,
        string? roughnessMap = null,
        string? bumpMap = null,
        string? normalMap = null,
        string? metalnessMap = null,
        float roughness = 0.5f,
        float metalness = 0.0f,
        string baseColor = "#ffffff")
    {
        if (string.IsNullOrWhiteSpace(colorMap))
            throw new ArgumentException("Color map is required", nameof(colorMap));

        // Ensure at least one additional map is provided as per acceptance criteria
        if (string.IsNullOrWhiteSpace(roughnessMap) && 
            string.IsNullOrWhiteSpace(bumpMap) && 
            string.IsNullOrWhiteSpace(normalMap))
        {
            throw new ArgumentException(
                "At least one additional map (roughness, bump, or normal) must be provided");
        }

        ColorMap = colorMap;
        RoughnessMap = roughnessMap;
        BumpMap = bumpMap;
        NormalMap = normalMap;
        MetalnessMap = metalnessMap;
        Roughness = Math.Clamp(roughness, 0f, 1f);
        Metalness = Math.Clamp(metalness, 0f, 1f);
        BaseColor = baseColor;
    }

    public void Update(
        string colorMap,
        string? roughnessMap = null,
        string? bumpMap = null,
        string? normalMap = null,
        string? metalnessMap = null,
        float roughness = 0.5f,
        float metalness = 0.0f,
        string baseColor = "#ffffff")
    {
        if (string.IsNullOrWhiteSpace(colorMap))
            throw new ArgumentException("Color map is required", nameof(colorMap));

        // Ensure at least one additional map is provided
        if (string.IsNullOrWhiteSpace(roughnessMap) && 
            string.IsNullOrWhiteSpace(bumpMap) && 
            string.IsNullOrWhiteSpace(normalMap))
        {
            throw new ArgumentException(
                "At least one additional map (roughness, bump, or normal) must be provided");
        }

        ColorMap = colorMap;
        RoughnessMap = roughnessMap;
        BumpMap = bumpMap;
        NormalMap = normalMap;
        MetalnessMap = metalnessMap;
        Roughness = Math.Clamp(roughness, 0f, 1f);
        Metalness = Math.Clamp(metalness, 0f, 1f);
        BaseColor = baseColor;
    }
}

