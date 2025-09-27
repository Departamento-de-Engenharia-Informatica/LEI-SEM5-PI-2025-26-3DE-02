
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;
using Backend.Infrastructure.Persistence;
using Scalar.AspNetCore;
using Backend.Domain.Entities.Vessels;
using Backend.Application.Staff;
using Backend.Infrastructure.Persistence.Staff;
using Backend.Domain.Staff;
using Backend.Application.Contracts.Interfaces;
using Backend.Domain.Interfaces;
using Backend.Application.Services;
using Backend.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
builder.Services.AddScoped<IVesselTypeService, VesselTypeService>();

// Register StaffMember dependencies
builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
builder.Services.AddScoped<IStaffMemberService, StaffMemberService>();

// Register Qualification dependencies
builder.Services.AddScoped<IQualificationRepository, QualificationRepository>();
builder.Services.AddScoped<QualificationService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
