namespace Application.Auth.Dtos;

public class ActivationCompleteRequestDto
{
    public string Token { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string ExternalId { get; set; } = string.Empty;
}
