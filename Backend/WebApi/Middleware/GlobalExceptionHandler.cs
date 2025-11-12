using Domain.Common;
using Domain.Auth;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Middleware;

public class GlobalExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        switch (exception)
        {
            case UnauthorizedException unauthorizedException:
                httpContext.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status401Unauthorized,
                            Title = "Unauthorized",
                            Detail = unauthorizedException.Message
                        }
                    });
            case ForbiddenException forbiddenException:
                httpContext.Response.StatusCode = StatusCodes.Status403Forbidden;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status403Forbidden,
                            Title = "Forbidden",
                            Detail = forbiddenException.Message
                        }
                    });
            case HttpException httpException:
                httpContext.Response.StatusCode = httpException.StatusCode;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = httpException.StatusCode,
                            Detail = httpException.Message
                        }
                    });
            case ArgumentException argumentException:
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status400BadRequest,
                            Detail = argumentException.Message
                        }
                    });
            case InvalidOperationException invalidOperationException:
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status400BadRequest,
                            Detail = invalidOperationException.Message
                        }
                    });
            default:
                httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;
                return await problemDetailsService.TryWriteAsync(
                    new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        Exception = exception,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status500InternalServerError,
                            Detail = "An error occurred."
                        }
                    });
        }
    }
}