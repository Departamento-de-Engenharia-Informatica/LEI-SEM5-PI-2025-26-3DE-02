using Application.Auth.Dtos;

namespace Application.Auth;

public interface IActivationService
{
    Task<string> CreateActivationTokenAsync(string userId);
    Task<ActivationTokenValidationDto> ValidateActivationTokenAsync(string token);
    Task<ActivationCompleteResponseDto> CompleteActivationAsync(ActivationCompleteRequestDto request);
}
