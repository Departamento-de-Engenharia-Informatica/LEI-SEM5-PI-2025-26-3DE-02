using Application.Dock;
using Application.Resource;
using Application.Staff;
using Application.StorageArea;
using Application.Vessel;
using Application.VesselVisit;
using Application.Visualization;
using Domain.Dock;
using Domain.ShippingAgent;
using Domain.Auth;
using Application.ShippingAgent;
using Application.Auth;
using Application.Auth.Providers;
using Infrastructure.ShippingAgent;
using Infrastructure.Auth;
using Domain.Resource;
using Domain.Staff;
using Domain.StorageArea;
using Domain.Vessel;
using Domain.VesselVisit;
using Infrastructure;
using Infrastructure.Dock;
using Infrastructure.Resource;
using Infrastructure.Staff;
using Infrastructure.StorageArea;
using Infrastructure.Vessel;
using Infrastructure.VesselVisit;
using Application.PrivacyPolicy;
using Domain.PrivacyPolicy;
using Infrastructure.PrivacyPolicy;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using WebApi.Middleware;
using System.Text.Json.Serialization;
using Domain.Shared;

using WebApi.Configuration;
using WebApi.Filters;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Add visualization.json as additional configuration source
builder.Configuration.AddJsonFile("visualization.json", optional: true, reloadOnChange: true);
{
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
    builder.Services.AddProblemDetails();
    builder.Services.AddControllers(options =>
        {
            options.Filters.Add<AuthorizationFilter>();
        })
        .AddJsonOptions(options => { options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()); });

    builder.Services.AddOpenApi();
    
    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseSqlServer(
            builder.Configuration.GetConnectionString("DefaultConnection"),
            sqlOptions => sqlOptions.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery)));

    var appUrlSettings = builder.Configuration.GetSection(AppUrlSettings.SectionName).Get<AppUrlSettings>();
    if (appUrlSettings != null)
    {
        appUrlSettings.Validate();
        builder.Services.AddSingleton(appUrlSettings);
    }
    else
    {
        appUrlSettings = new AppUrlSettings();
        builder.Services.AddSingleton(appUrlSettings);
    }

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowFrontend", policy =>
        {
            policy.WithOrigins(appUrlSettings.FrontendUrl)
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials();
        });
    });
    
    builder.Services.AddHttpClient();
    
    var authSettings = builder.Configuration.GetSection(AuthSettings.SectionName).Get<AuthSettings>();
    if (authSettings != null)
    {
        authSettings.Validate();
        builder.Services.AddSingleton(authSettings);
        builder.Logging.AddConsole();
        builder.Services.AddLogging();
    }
    
    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        var jwtSettings = authSettings!.Jwt;
        var key = Encoding.UTF8.GetBytes(jwtSettings.SecretKey);
        
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ClockSkew = TimeSpan.Zero
        };

        options.Events = new JwtBearerEvents
        {
            OnAuthenticationFailed = context =>
            {
                context.HttpContext.Items["AuthenticationError"] = context.Exception.Message;
                return Task.CompletedTask;
            }
        };
    })
    .AddGoogle(options =>
    {
        options.ClientId = authSettings!.Google.ClientId;
        options.ClientSecret = authSettings.Google.ClientSecret;
        options.SignInScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        options.SaveTokens = true;
    })
    .AddCookie();

    builder.Services.AddAuthorization();
    
    builder.Services.AddScoped<ITokenService, TokenService>();
    builder.Services.AddScoped<IEmailService, EmailService>();
    builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
    
    builder.Services.AddScoped<IUserRepository, UserRepository>();
    builder.Services.AddScoped<IUserCredentialRepository, UserCredentialRepository>();
    builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
    builder.Services.AddScoped<IActivationTokenRepository, ActivationTokenRepository>();
    
    builder.Services.AddScoped<IAuthenticationProvider, GoogleAuthenticationProvider>();
    
    builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

    builder.Services.AddScoped<IDataRequestRepository, DataRequestRepository>();
    builder.Services.AddScoped<IDataRightsService, DataRightsService>();

    builder.Services.AddScoped<IPrivacyPolicyRepository, PrivacyPolicyRepository>();
    builder.Services.AddScoped<IPrivacyPolicyService, PrivacyPolicyService>();
    
    builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
    builder.Services.AddScoped<IVesselTypeService, VesselTypeService>();

    builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
    builder.Services.AddScoped<IVesselRecordService, VesselRecordService>();

    builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
    builder.Services.AddScoped<IStaffMemberService, StaffMemberService>();

    builder.Services.AddScoped<IQualificationRepository, QualificationRepository>();
    builder.Services.AddScoped<QualificationService>();

    builder.Services.AddScoped<IDocksRepository, DocksRepository>();
    builder.Services.AddScoped<IDockService, DockService>();

    builder.Services.AddScoped<IOrganizationRepository, OrganizationRepository>();
    builder.Services.AddScoped<IOrganizationService, OrganizationService>();

    builder.Services.AddScoped<IRepresentativeRepository, RepresentativeRepository>();
    builder.Services.AddScoped<IRepresentativeService, RepresentativeService>();

    builder.Services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
    builder.Services.AddScoped<IStorageAreaService, StorageAreaService>();

    builder.Services.AddScoped<IResourceRepository, ResourceRepository>();
    builder.Services.AddScoped<IResourceService, ResourceService>();

    builder.Services.AddScoped<IVesselVisitRepository, VesselVisitRepository>();
    builder.Services.AddScoped<IVesselVisitService, VesselVisitService>();
    
    builder.Services.AddScoped<Application.Visualization.IVisualizationService, Application.Visualization.VisualizationService>();

}


var app = builder.Build();
{
    var logger = app.Services.GetRequiredService<ILogger<Program>>();
    var authSettings = app.Services.GetService<AuthSettings>();
    
    if (authSettings != null)
    {
        logger.LogInformation("Google OAuth configured with ClientId: {ClientId}", authSettings.Google.ClientId);
        logger.LogInformation("JWT configured with Issuer: {Issuer}, Audience: {Audience}", 
            authSettings.Jwt.Issuer, 
            authSettings.Jwt.Audience);
    }
    else
    {
        logger.LogWarning("Authentication configuration not found");
    }

    app.MapOpenApi();
    app.MapScalarApiReference();

    app.UseExceptionHandler();
    
    // Only use HTTPS redirection in production
    if (app.Environment.IsProduction())
    {
        app.UseHttpsRedirection();
    }
    
    app.UseStaticFiles();
    
    app.UseCors("AllowFrontend");
    
    app.UseRouting();
    
    app.UseAuthentication();
    app.UseMiddleware<AuthenticationMiddleware>();
    app.UseAuthorization();
    
    app.MapControllers();
    
    app.Run();
}

public partial class Program { }