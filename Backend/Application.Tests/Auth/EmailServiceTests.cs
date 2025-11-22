using Application.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using Moq.Protected;
using System.Net;
using Xunit;

namespace Application.Tests.Auth;

/// <summary>
/// Testes funcionais de caixa opaca com SUT = classe EmailService
/// Black-box functional tests with SUT = Class (EmailService with mocked HTTP client)
/// </summary>
[Trait("SUT", "Classe")]
public class EmailServiceTests
{
    private readonly Mock<ILogger<EmailService>> _loggerMock;
    private readonly Mock<IHttpClientFactory> _httpClientFactoryMock;
    private readonly Mock<HttpMessageHandler> _httpMessageHandlerMock;
    private readonly IConfiguration _configuration;

    public EmailServiceTests()
    {
        _loggerMock = new Mock<ILogger<EmailService>>();
        _httpClientFactoryMock = new Mock<IHttpClientFactory>();
        _httpMessageHandlerMock = new Mock<HttpMessageHandler>();

        var httpClient = new HttpClient(_httpMessageHandlerMock.Object);
        _httpClientFactoryMock.Setup(x => x.CreateClient(It.IsAny<string>())).Returns(httpClient);

        var inMemorySettings = new Dictionary<string, string>
        {
            {"MailerSend:ApiToken", "test-api-token"},
            {"MailerSend:FromEmail", "noreply@portauthority.com"},
            {"MailerSend:FromName", "Port Authority System"}
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(inMemorySettings!)
            .Build();
    }

    [Fact]
    public async Task SendActivationEmailAsync_WithValidConfiguration_SendsEmail()
    {
        // Arrange
        var emailService = new EmailService(_configuration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/token123";

        _httpMessageHandlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = HttpStatusCode.OK
            });

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        _httpMessageHandlerMock.Protected().Verify(
            "SendAsync",
            Times.Once(),
            ItExpr.Is<HttpRequestMessage>(req =>
                req.Method == HttpMethod.Post &&
                req.RequestUri!.ToString() == "https://api.mailersend.com/v1/email"),
            ItExpr.IsAny<CancellationToken>());
    }

    [Fact]
    public async Task SendActivationEmailAsync_WithoutConfiguration_LogsWarning()
    {
        // Arrange
        var emptySettings = new Dictionary<string, string>();
        var emptyConfiguration = new ConfigurationBuilder()
            .AddInMemoryCollection(emptySettings!)
            .Build();

        var emailService = new EmailService(emptyConfiguration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/token123";

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        _loggerMock.Verify(
            x => x.Log(
                LogLevel.Warning,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((v, t) => v.ToString()!.Contains("MailerSend not configured")),
                It.IsAny<Exception>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);

        // Should not call HTTP client
        _httpMessageHandlerMock.Protected().Verify(
            "SendAsync",
            Times.Never(),
            ItExpr.IsAny<HttpRequestMessage>(),
            ItExpr.IsAny<CancellationToken>());
    }

    [Fact]
    public async Task SendActivationEmailAsync_ApiFailure_LogsError()
    {
        // Arrange
        var emailService = new EmailService(_configuration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/token123";

        _httpMessageHandlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = HttpStatusCode.BadRequest,
                Content = new StringContent("API Error")
            });

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        _loggerMock.Verify(
            x => x.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((v, t) => v.ToString()!.Contains("Failed to send activation email")),
                It.IsAny<Exception>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);
    }

    [Fact]
    public async Task SendActivationEmailAsync_HttpException_LogsError()
    {
        // Arrange
        var emailService = new EmailService(_configuration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/token123";

        _httpMessageHandlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(new HttpRequestException("Network error"));

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        _loggerMock.Verify(
            x => x.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((v, t) => v.ToString()!.Contains("Error sending activation email")),
                It.IsAny<Exception>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);
    }

    [Fact]
    public async Task SendActivationEmailAsync_SuccessfulSend_LogsInformation()
    {
        // Arrange
        var emailService = new EmailService(_configuration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/token123";

        _httpMessageHandlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = HttpStatusCode.OK
            });

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        _loggerMock.Verify(
            x => x.Log(
                LogLevel.Information,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((v, t) => v.ToString()!.Contains("Activation email sent successfully")),
                It.IsAny<Exception>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);
    }

    [Fact]
    public async Task SendActivationEmailAsync_IncludesActivationLinkInRequest()
    {
        // Arrange
        var emailService = new EmailService(_configuration, _loggerMock.Object, _httpClientFactoryMock.Object);
        var email = "test@example.com";
        var activationLink = "https://example.com/activate/unique-token-123";
        string? requestBody = null;

        _httpMessageHandlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .Callback<HttpRequestMessage, CancellationToken>(async (request, _) =>
            {
                requestBody = await request.Content!.ReadAsStringAsync();
            })
            .ReturnsAsync(new HttpResponseMessage
            {
                StatusCode = HttpStatusCode.OK
            });

        // Act
        await emailService.SendActivationEmailAsync(email, activationLink);

        // Assert
        Assert.NotNull(requestBody);
        Assert.Contains(activationLink, requestBody);
        Assert.Contains(email, requestBody);
    }
}
