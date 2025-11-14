using Domain.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace WebApi.Filters;

public class AuthorizationFilter : IAsyncActionFilter
{
    private readonly ILogger<AuthorizationFilter> _logger;

    public AuthorizationFilter(ILogger<AuthorizationFilter> logger)
    {
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var endpoint = context.HttpContext.GetEndpoint();
        var authorizeAttributes = endpoint?.Metadata.GetMetadata<AuthorizeRoleAttribute>();

        if (authorizeAttributes == null)
        {
            await next();
            return;
        }

        var userRole = context.HttpContext.Items["Role"] as string;
        var userId = context.HttpContext.Items["UserId"] as string;

        if (!authorizeAttributes.HasRequiredRole(userRole))
        {
            _logger.LogWarning(
                "User {UserId} with role [{UserRole}] attempted to access endpoint requiring roles [{RequiredRoles}]",
                userId ?? "unknown",
                userRole ?? "none",
                string.Join(", ", authorizeAttributes.Roles));

            throw new ForbiddenException(
                $"User does not have required role. Required: {string.Join(", ", authorizeAttributes.Roles)}");
        }

        _logger.LogDebug("User {UserId} authorized for endpoint", userId);
        await next();
    }
}
