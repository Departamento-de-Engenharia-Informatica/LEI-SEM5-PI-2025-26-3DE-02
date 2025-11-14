namespace Application.Auth.Dtos;

public class ActivationTokenValidationDto
{
    public string UserId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
}
