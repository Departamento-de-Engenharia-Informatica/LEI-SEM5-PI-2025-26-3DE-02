namespace Application.Visualization.Dtos;

/// <summary>
/// DTO for geometry/positioning configuration of 3D elements
/// </summary>
public class GeometryConfigDto
{
    public float PositionX { get; set; } = 0f;
    public float PositionY { get; set; } = 0f;
    public float PositionZ { get; set; } = 0f;
    public float? Width { get; set; }
    public float? Height { get; set; }
    public float? Depth { get; set; }
    public float RotationX { get; set; } = 0f;
    public float RotationY { get; set; } = 0f;
    public float RotationZ { get; set; } = 0f;

    public GeometryConfigDto() { }

    public GeometryConfigDto(
        float positionX = 0f,
        float positionY = 0f,
        float positionZ = 0f,
        float? width = null,
        float? height = null,
        float? depth = null,
        float rotationX = 0f,
        float rotationY = 0f,
        float rotationZ = 0f)
    {
        PositionX = positionX;
        PositionY = positionY;
        PositionZ = positionZ;
        Width = width;
        Height = height;
        Depth = depth;
        RotationX = rotationX;
        RotationY = rotationY;
        RotationZ = rotationZ;
    }
}

