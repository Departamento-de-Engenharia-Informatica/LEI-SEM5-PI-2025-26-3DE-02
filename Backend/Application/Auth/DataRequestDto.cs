namespace Application.Auth;

using Domain.Auth;

public class DataRequestDto
{
    public string Id { get; set; }
    public string Type { get; set; }
    public string Status { get; set; }
    public DateTime RequestedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string Details { get; set; }

    public static DataRequestDto FromEntity(DataRequest request)
    {
        return new DataRequestDto
        {
            Id = request.Id.Value.ToString(),
            Type = request.Type.ToString(),
            Status = request.Status.ToString(),
            RequestedAt = request.RequestedAt,
            CompletedAt = request.CompletedAt,
            Details = request.Details
        };
    }
}
