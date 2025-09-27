using Application.Staff;
using Application.Vessel;
using Domain.Staff;
using Domain.Vessel;
using Infrastructure;
using Infrastructure.Staff;
using Infrastructure.Vessel;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);
{
    builder.Services.AddOpenApi();
    builder.Services.AddControllers();

    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
    
    builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
    builder.Services.AddScoped<IVesselTypeService, VesselTypeService>();
    
    builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
    builder.Services.AddScoped<IStaffMemberService, StaffMemberService>();
    
    builder.Services.AddScoped<IQualificationRepository, QualificationRepository>();
    builder.Services.AddScoped<QualificationService>();
}


var app = builder.Build();
{
    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi();
        app.MapScalarApiReference();
    }

    
    app.UseHttpsRedirection();
    app.UseAuthorization();
    app.MapControllers();
    app.Run();
}