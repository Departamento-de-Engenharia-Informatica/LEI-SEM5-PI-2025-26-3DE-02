using Microsoft.EntityFrameworkCore;
using Oem.Domain.Entities;

namespace Oem.Infrastructure.Persistence;

public class OemDbContext : DbContext
{
    public OemDbContext(DbContextOptions<OemDbContext> options) : base(options)
    {
    }

    public DbSet<OperationPlan> OperationPlans => Set<OperationPlan>();
    public DbSet<OperationTask> OperationTasks => Set<OperationTask>();
    public DbSet<AssignedResource> AssignedResources => Set<AssignedResource>();
    public DbSet<Resource> Resources => Set<Resource>();
    public DbSet<VvnMapping> VvnMappings => Set<VvnMapping>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<OperationPlan>(entity =>
        {
            entity.ToTable("operation_plans");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Algorithm).HasMaxLength(128).IsRequired();
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(64);
            entity.Property(x => x.CreatedByUserId).HasMaxLength(128);
            entity.Property(x => x.CreatedByName).HasMaxLength(256);
            entity.Property(x => x.Notes).HasMaxLength(1024);
            entity.HasIndex(x => new { x.TargetDate, x.VvnId });
            entity.HasMany(x => x.Tasks)
                  .WithOne()
                  .HasForeignKey(x => x.OperationPlanId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OperationTask>(entity =>
        {
            entity.ToTable("operation_tasks");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.OperationType).HasMaxLength(128).IsRequired();
            entity.Property(x => x.Location).HasMaxLength(256);
            entity.Property(x => x.Remarks).HasMaxLength(1024);
            entity.HasMany(x => x.Resources)
                  .WithOne()
                  .HasForeignKey(x => x.OperationTaskId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AssignedResource>(entity =>
        {
            entity.ToTable("assigned_resources");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.ResourceType).HasMaxLength(128).IsRequired();
            entity.Property(x => x.Metadata).HasColumnType("nvarchar(max)");
        });

        modelBuilder.Entity<Resource>(entity =>
        {
            entity.ToTable("resources");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.ExternalId).HasMaxLength(200).IsRequired();
            entity.Property(x => x.ResourceType).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Metadata).HasMaxLength(500);
            entity.HasIndex(x => new { x.ExternalId, x.ResourceType }).IsUnique();
        });

        modelBuilder.Entity<VvnMapping>(entity =>
        {
            entity.ToTable("vvn_mappings");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.ExternalVesselId).HasMaxLength(200).IsRequired();
            entity.HasIndex(x => x.ExternalVesselId).IsUnique();
        });

        modelBuilder.Entity<AuditEntry>(entity =>
        {
            entity.ToTable("audit_entries");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.EntityType).HasMaxLength(128);
            entity.Property(x => x.Action).HasMaxLength(64);
            entity.Property(x => x.ActorId).HasMaxLength(128);
            entity.Property(x => x.Metadata).HasColumnType("nvarchar(max)");
            entity.HasIndex(x => new { x.EntityId, x.EntityType });
        });
    }
}
