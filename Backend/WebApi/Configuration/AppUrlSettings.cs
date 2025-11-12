namespace WebApi.Configuration;

public class AppUrlSettings
{
    public const string SectionName = "AppUrls";

    public string FrontendUrl { get; set; } = "http://localhost:5173";
    public string BackendUrl { get; set; } = "http://localhost:5000";

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(FrontendUrl))
            throw new InvalidOperationException("AppUrls:FrontendUrl is not configured");
        
        if (string.IsNullOrWhiteSpace(BackendUrl))
            throw new InvalidOperationException("AppUrls:BackendUrl is not configured");
        
        if (!Uri.TryCreate(FrontendUrl, UriKind.Absolute, out _))
            throw new InvalidOperationException("AppUrls:FrontendUrl is not a valid URL");
        
        if (!Uri.TryCreate(BackendUrl, UriKind.Absolute, out _))
            throw new InvalidOperationException("AppUrls:BackendUrl is not a valid URL");
    }
}
