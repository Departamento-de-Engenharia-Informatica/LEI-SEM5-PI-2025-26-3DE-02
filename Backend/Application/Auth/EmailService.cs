using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Application.Auth;

public class EmailService : IEmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailService> _logger;
    private readonly HttpClient _httpClient;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger, IHttpClientFactory httpClientFactory)
    {
        _configuration = configuration;
        _logger = logger;
        _httpClient = httpClientFactory.CreateClient();
    }

    public async Task SendActivationEmailAsync(string email, string activationLink)
    {
        var apiToken = _configuration["MailerSend:ApiToken"];
        var fromEmail = _configuration["MailerSend:FromEmail"];
        var fromName = _configuration["MailerSend:FromName"] ?? "Port Authority System";

        if (string.IsNullOrEmpty(apiToken) || string.IsNullOrEmpty(fromEmail))
        {
            _logger.LogWarning("MailerSend not configured. Email would be sent to {Email} with link: {Link}", email, activationLink);
            return;
        }

        try
        {
            var emailBody = new
            {
                from = new
                {
                    email = fromEmail,
                    name = fromName
                },
                to = new[]
                {
                    new
                    {
                        email = email
                    }
                },
                subject = "Activate Your Account - Port Authority System",
                html = GenerateActivationEmailHtml(activationLink),
                text = $"Welcome to the Port Authority System! Please activate your account by clicking the following link: {activationLink}"
            };

            var json = JsonSerializer.Serialize(emailBody);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var request = new HttpRequestMessage(HttpMethod.Post, "https://api.mailersend.com/v1/email")
            {
                Content = content
            };
            request.Headers.Add("X-Requested-With", "XMLHttpRequest");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiToken);

            var response = await _httpClient.SendAsync(request);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("Activation email sent successfully to {Email}", email);
            }
            else
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Failed to send activation email to {Email}. Status: {StatusCode}, Error: {Error}", 
                    email, response.StatusCode, errorContent);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error sending activation email to {Email}", email);
        }
    }

    private string GenerateActivationEmailHtml(string activationLink)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset=""UTF-8"">
    <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
    <style>
        body {{
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }}
        .container {{
            background-color: #f9f9f9;
            border-radius: 10px;
            padding: 30px;
            border: 1px solid #ddd;
        }}
        .header {{
            background-color: #2563eb;
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            text-align: center;
        }}
        .content {{
            background-color: white;
            padding: 30px;
            border-radius: 0 0 10px 10px;
        }}
        .button {{
            display: inline-block;
            padding: 15px 30px;
            background-color: #2563eb;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
        }}
        .footer {{
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            color: #666;
        }}
        .warning {{
            background-color: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 15px;
            margin: 20px 0;
        }}
    </style>
</head>
<body>
    <div class=""container"">
        <div class=""header"">
            <h1>Welcome to Port Authority System</h1>
        </div>
        <div class=""content"">
            <h2>Activate Your Account</h2>
            <p>Hello,</p>
            <p>An administrator has registered you for the Port Authority System. To complete your account setup and gain access to the system, please click the button below:</p>
            
            <div style=""text-align: center;"">
                <a href=""{activationLink}"" class=""button"">Activate My Account</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style=""word-break: break-all; color: #2563eb;"">{activationLink}</p>
            
            <div class=""warning"">
                <strong>Important:</strong> This activation link will expire in 48 hours. If you don't activate your account within this time, you'll need to contact your administrator for a new activation link.
            </div>
            
            <p>If you didn't expect this email or have any questions, please contact your system administrator.</p>
            
            <p>Best regards,<br>Port Authority System Team</p>
        </div>
        <div class=""footer"">
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>";
    }
}

