using Microsoft.Extensions.DependencyInjection;

namespace Oem.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Application-level registrations (validators, mediators, etc.) can be added here.
        return services;
    }
}
