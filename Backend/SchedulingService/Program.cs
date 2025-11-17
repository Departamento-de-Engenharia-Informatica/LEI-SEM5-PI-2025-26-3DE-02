using Microsoft.Extensions.Options;
using Microsoft.OpenApi.Models;
using PrologConnector.Models;
using PrologConnector.Services;
using SchedulingService.Clients;
using SchedulingService.Contracts;
using SchedulingService.Options;
using SchedulingService.Services;

var builder = WebApplication.CreateBuilder(args);

// Bind this service to a non-conflicting port by default.
// Prefer the environment variable `ASPNETCORE_URLS` when provided (used in Docker).
var urlsEnv = Environment.GetEnvironmentVariable("ASPNETCORE_URLS");
if (!string.IsNullOrWhiteSpace(urlsEnv))
{
    builder.WebHost.UseUrls(urlsEnv);
}
else
{
    // Default to localhost:5182 for local development
    builder.WebHost.UseUrls("http://localhost:5182");
}

// Add CORS policy to allow frontend requests
var corsOrigins = builder.Configuration.GetValue<string>("CORS:AllowedOrigins")
                  ?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                  ?? new[] { "http://localhost:5173", "http://localhost:5000" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(corsOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Scheduling Service API",
        Version = "v1",
        Description = "Microserviço de Planning & Scheduling (US 3.4.1/3.4.2)."
    });
});

builder.Services.Configure<ExternalServicesOptions>(builder.Configuration.GetSection("ExternalServices"));
builder.Services.Configure<PrologSettings>(builder.Configuration.GetSection("Prolog"));
builder.Services.Configure<ServiceAccountOptions>(builder.Configuration.GetSection("ServiceAccount"));

builder.Services.AddHttpClient();
builder.Services.AddHttpClient("ServiceTokenClient");

builder.Services.AddSingleton<IServiceTokenProvider, ServiceTokenProvider>();
builder.Services.AddTransient<ServiceAccountAuthenticationHandler>();

builder.Services.AddHttpClient<VvnClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<ServiceAccountAuthenticationHandler>();
builder.Services.AddHttpClient<DockClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<ServiceAccountAuthenticationHandler>();
builder.Services.AddHttpClient<StaffClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<ServiceAccountAuthenticationHandler>();
builder.Services.AddHttpClient<ResourceClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<ServiceAccountAuthenticationHandler>();
builder.Services.AddHttpClient<StorageAreaClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<ServiceAccountAuthenticationHandler>();

// Real implementation using PrologConnector
builder.Services.AddScoped<IDailySchedulingService, PrologDailySchedulingService>();
builder.Services.AddScoped<ISchedulingService, PrologProcessService>();

var app = builder.Build();

//if (app.Environment.IsDevelopment())
//{
   // app.UseSwagger();
   // app.UseSwaggerUI();
//}

    app.UseSwagger();
    app.UseSwaggerUI();

// Enable CORS
app.UseCors("AllowFrontend");

app.UseHttpsRedirection();

app.MapPost("/schedule", async (DailyScheduleRequest request, IDailySchedulingService service, CancellationToken ct) =>
{
    var result = await service.ScheduleAsync(request, ct);
    return Results.Ok(result);
})
.WithName("ScheduleDaily");

app.MapPost("/schedule/optimal", async (DailyScheduleRequest request, IDailySchedulingService service, CancellationToken ct) =>
{
    var result = await service.ScheduleAsync(request, ct);
    result.Message = "Scheduling computed using optimal algorithm (mock)";
    return Results.Ok(result);
})
.WithName("ScheduleDailyOptimal");

app.MapPost("/schedule/heuristic", async (DailyScheduleRequest request, IDailySchedulingService service, CancellationToken ct) =>
{
    var result = await service.ScheduleAsync(request, ct);
    result.Message = "Scheduling computed using heuristic algorithm (mock)";
    return Results.Ok(result);
})
.WithName("ScheduleDailyHeuristic");

app.Run();

static Uri ResolveExternalBaseUrl(IServiceProvider sp)
{
    var options = sp.GetRequiredService<IOptions<ExternalServicesOptions>>().Value;
    if (string.IsNullOrWhiteSpace(options.BaseUrl))
    {
        throw new InvalidOperationException("ExternalServices:BaseUrl configuration is required for SchedulingService clients.");
    }

    return new Uri(options.BaseUrl);
}
