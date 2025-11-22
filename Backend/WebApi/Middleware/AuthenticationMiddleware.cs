using Application.Auth;
using Domain.Auth;

namespace WebApi.Middleware;

public class AuthenticationMiddleware(RequestDelegate next, ILogger<AuthenticationMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context, ITokenService tokenService)
    {
        // Skip authentication for CORS preflight requests
        if (context.Request.Method == "OPTIONS")
        {
            await next(context);
            return;
        }

        // Skip authentication for auth endpoints (login, callback, refresh, activation, service-token)
        if (context.Request.Path.StartsWithSegments("/api/auth/login") ||
            context.Request.Path.StartsWithSegments("/api/auth/callback") ||
            context.Request.Path.StartsWithSegments("/api/auth/refresh") ||
            context.Request.Path.StartsWithSegments("/api/auth/activation") ||
            context.Request.Path.StartsWithSegments("/api/auth/service-token"))
        {
            await next(context);
            return;
        }

        var endpoint = context.GetEndpoint();
        var skipAuth = endpoint?.Metadata.GetMetadata<SkipAuthenticationAttribute>() != null;

        if (skipAuth)
        {
            await next(context);
            return;
        }

        var authHeader = context.Request.Headers.Authorization.FirstOrDefault();

        if (string.IsNullOrWhiteSpace(authHeader))
        {
            logger.LogWarning("Missing Authorization header for {Path}", context.Request.Path);
            throw new UnauthorizedException("Authorization header is required");
        }

        var token = authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
            ? authHeader["Bearer ".Length..].Trim()
            : authHeader;

        var validationResult = await tokenService.ValidateTokenAsync(token);

        if (!validationResult.IsValid)
        {
            logger.LogWarning("Token validation failed: {Error}", validationResult.ErrorMessage);
            throw new UnauthorizedException(validationResult.ErrorMessage ?? "Invalid token");
        }

        context.Items["UserId"] = validationResult.UserId;
        context.Items["Email"] = validationResult.Email;
        context.Items["Role"] = validationResult.Role?.ToString();

        logger.LogDebug("User {UserId} ({Email}) authenticated with role: {Role}", 
            validationResult.UserId,
            validationResult.Email,
            validationResult.Role?.ToString() ?? "None");

        await next(context);
    }
}

public static class AuthenticationMiddlewareExtensions
{
    public static async Task UseAuthenticationMiddleware(this IApplicationBuilder builder, ITokenService tokenService)
    {
        builder.UseRouting();

        builder.UseAuthentication();
        builder.UseMiddleware<AuthenticationMiddleware>();
        builder.UseAuthorization();
    }
}
