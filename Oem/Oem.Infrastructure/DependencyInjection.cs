using System;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Oem.Application.Contracts.Services;
using Oem.Infrastructure.Options;
using Oem.Infrastructure.Persistence;
using Oem.Infrastructure.Services;

namespace Oem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("OemDatabase");

        services.AddDbContext<OemDbContext>(options =>
        {
            options.UseSqlServer(connectionString);
        });

        services.Configure<SchedulingOptions>(configuration.GetSection("Scheduling"));
        services.AddHttpClient("Scheduling", (sp, client) =>
        {
            var opts = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<SchedulingOptions>>().Value;
            client.BaseAddress = new Uri(opts.BaseUrl);
            client.Timeout = TimeSpan.FromSeconds(opts.TimeoutSeconds <= 0 ? 30 : opts.TimeoutSeconds);
        });

        services.AddScoped<IOperationPlanService, OperationPlanService>();

        return services;
    }
}
