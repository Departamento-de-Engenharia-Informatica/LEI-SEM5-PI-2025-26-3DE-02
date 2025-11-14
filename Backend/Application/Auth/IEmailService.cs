namespace Application.Auth;

public interface IEmailService
{
    Task SendActivationEmailAsync(string email, string activationLink);
}
