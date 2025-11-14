namespace Application.Auth;

public class EmailService : IEmailService
{
    public Task SendActivationEmailAsync(string email, string activationLink)
    {
        Console.WriteLine($"[Mock Email] Activation email would be sent to {email} with link: {activationLink}");
        return Task.CompletedTask;
    }
}
