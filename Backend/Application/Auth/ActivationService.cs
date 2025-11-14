using Application.Auth.Dtos;
using Domain.Auth;
using Domain.Common;
using Microsoft.Extensions.Configuration;

namespace Application.Auth;

public class ActivationService : IActivationService
{
    private readonly IActivationTokenRepository _activationTokenRepository;
    private readonly IUserRepository _userRepository;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;

    public ActivationService(
        IActivationTokenRepository activationTokenRepository,
        IUserRepository userRepository,
        IEmailService emailService,
        IConfiguration configuration)
    {
        _activationTokenRepository = activationTokenRepository;
        _userRepository = userRepository;
        _emailService = emailService;
        _configuration = configuration;
    }

    public async Task<string> CreateActivationTokenAsync(string userId)
    {
        var user = await _userRepository.GetByIdAsync(new UserId(userId));
        if (user == null)
            throw new NotFoundHttpException("User not found");

        await _activationTokenRepository.DeleteByUserIdAsync(user.Id);

        var token = GenerateSecureToken();
        var expirationHours = int.Parse(_configuration.GetSection("ActivationToken")["ExpirationHours"] ?? "48");
        var expiresAt = DateTime.UtcNow.AddHours(expirationHours);

        var activationToken = new ActivationToken(
            ActivationTokenId.Create(),
            user.Id,
            token,
            expiresAt
        );

        await _activationTokenRepository.AddAsync(activationToken);

        var frontendUrl = _configuration.GetSection("AppUrls")["FrontendUrl"] ?? "http://localhost:5173";
        var activationLink = $"{frontendUrl}/activate?token={token}";
        
        await _emailService.SendActivationEmailAsync(user.Email, activationLink);

        return token;
    }

    public async Task<ActivationTokenValidationDto> ValidateActivationTokenAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
            throw new BadRequestHttpException("Token is required");

        var activationToken = await _activationTokenRepository.GetByTokenAsync(token);
        
        if (activationToken == null)
            throw new NotFoundHttpException("Invalid activation token");

        if (activationToken.IsExpired())
            throw new BadRequestHttpException("Activation token has expired");

        if (activationToken.IsUsed)
            throw new BadRequestHttpException("Activation token has already been used");

        var user = await _userRepository.GetByIdAsync(activationToken.UserId);
        if (user == null)
            throw new NotFoundHttpException("User not found");

        return new ActivationTokenValidationDto
        {
            UserId = user.Id.AsString(),
            Email = user.Email
        };
    }

    public async Task<ActivationCompleteResponseDto> CompleteActivationAsync(ActivationCompleteRequestDto request)
    {
        if (string.IsNullOrWhiteSpace(request.Token))
            throw new BadRequestHttpException("Token is required");

        if (string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestHttpException("Email is required");

        if (string.IsNullOrWhiteSpace(request.ExternalId))
            throw new BadRequestHttpException("External ID is required");

        var activationToken = await _activationTokenRepository.GetByTokenAsync(request.Token);
        
        if (activationToken == null)
            throw new NotFoundHttpException("Invalid activation token");

        if (activationToken.IsExpired())
            throw new BadRequestHttpException("Activation token has expired");

        if (activationToken.IsUsed)
            throw new BadRequestHttpException("Activation token has already been used");

        var user = await _userRepository.GetByIdAsync(activationToken.UserId);
        if (user == null)
            throw new NotFoundHttpException("User not found");

        if (!user.Email.Equals(request.Email, StringComparison.OrdinalIgnoreCase))
            throw new BadRequestHttpException("Email does not match the user for this activation token");

        if (!string.IsNullOrWhiteSpace(user.GoogleId) && !user.GoogleId.Equals(request.ExternalId))
            throw new BadRequestHttpException("External ID does not match the user for this activation token");

        if (string.IsNullOrWhiteSpace(user.GoogleId))
        {
            user.UpdateProfile(user.Name, request.Email);
        }

        user.Reactivate();
        await _userRepository.UpdateAsync(user);

        activationToken.MarkAsUsed();
        await _activationTokenRepository.UpdateAsync(activationToken);

        return new ActivationCompleteResponseDto
        {
            UserId = user.Id.AsString(),
            Email = user.Email,
            Message = "Account activated successfully"
        };
    }

    private string GenerateSecureToken()
    {
        return Convert.ToBase64String(Guid.NewGuid().ToByteArray()) + 
               Convert.ToBase64String(Guid.NewGuid().ToByteArray());
    }
}
