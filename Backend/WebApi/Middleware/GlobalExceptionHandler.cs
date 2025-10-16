using Domain.Common;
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