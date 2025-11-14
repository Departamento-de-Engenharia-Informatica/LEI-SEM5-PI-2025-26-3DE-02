namespace Application.Auth.Dtos;

public class AuthResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public int AccessTokenExpiresIn { get; set; }
    public int RefreshTokenExpiresIn { get; set; }
    public UserDto User { get; set; } = null!;
}
