using Application.Dock;
using Application.Resource;
using Application.Staff;
using Application.StorageArea;
using Application.Vessel;
using Domain.Dock;
using Domain.ShippingAgent;
using Application.ShippingAgent;
using Infrastructure.ShippingAgent;
using Domain.Resource;
using Domain.Staff;
using Domain.StorageArea;
using Domain.Vessel;
using Infrastructure;
using Infrastructure.Dock;
using Infrastructure.Resource;
using Infrastructure.Staff;
using Infrastructure.StorageArea;
using Infrastructure.Vessel;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using WebApi.Middleware;
using System.Text.Json.Serialization;
using Domain.Shared;

var builder = WebApplication.CreateBuilder(args);
{
    builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
    builder.Services.AddProblemDetails();
    builder.Services.AddControllers()
        .AddJsonOptions(options => { options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()); });

    builder.Services.AddOpenApi();

    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

    builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
    
    builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
    builder.Services.AddScoped<IVesselTypeService, VesselTypeService>();

    builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
    builder.Services.AddScoped<IVesselRecordService, VesselRecordService>();

    builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
    builder.Services.AddScoped<StaffMemberService>();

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
}


var app = builder.Build();
{
    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
        app.MapScalarApiReference();
    }

    app.UseExceptionHandler();
    app.UseHttpsRedirection();
    app.UseAuthorization();

    app.MapControllers();
    app.Run();
}