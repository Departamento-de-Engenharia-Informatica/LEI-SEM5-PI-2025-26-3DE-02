using Microsoft.Extensions.Options;
using Microsoft.OpenApi.Models;
using PrologConnector.Models;
using PrologConnector.Services;
using SchedulingService.Clients;
using SchedulingService.Contracts;
using SchedulingService.Options;
using SchedulingService.Services;

var builder = WebApplication.CreateBuilder(args);

var serviceUrl = builder.Configuration.GetValue<string>("ServiceUrl");
if (!string.IsNullOrWhiteSpace(serviceUrl))
{
    builder.WebHost.UseUrls(serviceUrl);
}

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
builder.Services.Configure<JwtAuthOptions>(builder.Configuration.GetSection("Authentication:Jwt"));

builder.Services.AddSingleton<IJwtTokenProvider, JwtTokenProvider>();
builder.Services.AddTransient<AuthorizationHeaderHandler>();

builder.Services.AddHttpClient<VvnClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<AuthorizationHeaderHandler>();
builder.Services.AddHttpClient<DockClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<AuthorizationHeaderHandler>();
builder.Services.AddHttpClient<StaffClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<AuthorizationHeaderHandler>();
builder.Services.AddHttpClient<ResourceClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<AuthorizationHeaderHandler>();
builder.Services.AddHttpClient<StorageAreaClient>((sp, client) => client.BaseAddress = ResolveExternalBaseUrl(sp))
    .AddHttpMessageHandler<AuthorizationHeaderHandler>();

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
