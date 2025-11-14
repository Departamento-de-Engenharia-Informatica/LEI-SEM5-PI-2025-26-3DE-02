namespace Application.Auth.Dtos;

public class GoogleCallbackResultDto
{
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
    public string? Email { get; set; }
    public string? GoogleId { get; set; }
    public string? Name { get; set; }
}
