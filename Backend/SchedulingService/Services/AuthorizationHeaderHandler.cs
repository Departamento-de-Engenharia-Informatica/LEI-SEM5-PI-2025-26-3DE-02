using System.Net.Http.Headers;

namespace SchedulingService.Services;

public class AuthorizationHeaderHandler : DelegatingHandler
{
    private readonly IJwtTokenProvider _tokenProvider;

    public AuthorizationHeaderHandler(IJwtTokenProvider tokenProvider)
    {
        _tokenProvider = tokenProvider;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var token = await _tokenProvider.GetTokenAsync(cancellationToken);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await base.SendAsync(request, cancellationToken);
    }
}
