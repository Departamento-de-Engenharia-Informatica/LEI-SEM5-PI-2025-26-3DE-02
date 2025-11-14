using Application.Dock;
using Application.Resource;
using Application.Staff;
using Application.StorageArea;
using Application.Vessel;
using Application.VesselVisit;
using Domain.Dock;
using Domain.ShippingAgent;
using Application.ShippingAgent;
using Infrastructure.ShippingAgent;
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
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using WebApi.Middleware;
using System.Text.Json.Serialization;
using Domain.Shared;
using PrologConnector.Models;
using PrologConnector.Services;

var builder = WebApplication.CreateBuilder(args);
{
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
    builder.Services.AddProblemDetails();
    builder.Services.AddControllers()
        .AddJsonOptions(options => { options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()); });

    builder.Services.AddOpenApi();
    
    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowFrontend", policy =>
        {
            policy.WithOrigins("http://localhost:5173")
                .AllowAnyHeader()
                .AllowAnyMethod();
        });
    });
    
    builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
    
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

    builder.Services.Configure<PrologSettings>(builder.Configuration.GetSection("PrologSettings"));
    builder.Services.AddSingleton<ISchedulingService, PrologProcessService>();
}


var app = builder.Build();
{
    // Enable OpenAPI documentation in all environments
    app.MapOpenApi();
    app.MapScalarApiReference();

    app.UseExceptionHandler();
    app.UseHttpsRedirection();
    
    // Serve static files (frontend) from wwwroot
    app.UseStaticFiles();
    
    app.UseCors("AllowFrontend");
    app.UseAuthorization();
    
    app.MapControllers();
    
    // Serve index.html for SPA routing
    app.MapFallbackToFile("index.html");
    
    app.Run();
}

// Make Program accessible for integration tests
public partial class Program { }