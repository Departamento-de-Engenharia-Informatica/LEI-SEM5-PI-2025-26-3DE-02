using Domain.Staff;
using Domain.Vessel;
using Microsoft.EntityFrameworkCore;
using DockEntity = Domain.Dock.Dock;
using StorageAreaEntity = Domain.StorageArea.StorageArea;

namespace Infrastructure;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<VesselType> VesselTypes { get; set; } = null!;
    public DbSet<VesselRecord> VesselRecords { get; set; } = null!;
    public DbSet<StaffMember> StaffMembers { get; set; } = null!;
    public DbSet<Qualification> Qualifications { get; set; } = null!;
    public DbSet<DockEntity> Docks { get; set; } = null!;
    public DbSet<StorageAreaEntity> StorageAreas { get; set; } = null!;


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Qualification>(entity =>
        {
            entity.HasKey(q => q.Id);
            entity.Property(q => q.Code).IsRequired();
            entity.Property(q => q.Name).IsRequired();
            entity.Property(q => q.CreatedAt).IsRequired();
            entity.Property(q => q.UpdatedAt).IsRequired();
            entity.HasIndex(q => q.Code).IsUnique();
        });

        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<VesselType>(entity =>
        {
            entity.HasKey(v => v.Id);
            entity.Property(v => v.Name).IsRequired();
            entity.Property(v => v.Description).IsRequired();
            entity.Property(v => v.Capacity).IsRequired();

            entity.OwnsOne(v => v.Dimensions, dimensions =>
            {
                dimensions.Property(d => d.MaxNumberOfRows)
                    .HasColumnName("MaxNumberOfRows");
                dimensions.Property(d => d.MaxNumberOfBays)
                    .HasColumnName("MaxNumberOfBays");
                dimensions.Property(d => d.MaxNumberOfTiers)
                    .HasColumnName("MaxNumberOfTiers");
            });
        });

        modelBuilder.Entity<VesselRecord>(entity =>
        {
            entity.HasKey(v => v.ImoNumber);
            entity.Property(v => v.Name).IsRequired();

            entity
                .Property(v => v.ImoNumber)
                .HasConversion(imo => imo.Value, value => Imo.FromString(value))
                .ValueGeneratedNever()
                .HasColumnName("ImoNumber")
                .IsRequired();

            entity.HasOne(v => v.VesselType)
                .WithMany()
                .HasForeignKey(v => v.VesselTypeId);
        });

        // StaffMember seeding removed due to value object and enum mapping issues
        // StaffMember mapping
        modelBuilder.Entity<StaffMember>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.ShortName).IsRequired();
            entity.Property(e => e.Status).IsRequired();
            entity.Property(e => e.CreatedAt).IsRequired();
            entity.Property(e => e.UpdatedAt).IsRequired();
            entity.HasIndex(e => e.Id).IsUnique();
            entity.OwnsOne(e => e.Email);
            entity.OwnsOne(e => e.Phone);
            entity.OwnsOne(e => e.OperationalWindow);
            // Map StatusChangeHistory as owned collection
            entity.OwnsMany(e => e.StatusChangeHistory, b =>
            {
                b.WithOwner().HasForeignKey("StaffMemberId");
                b.HasKey("StaffMemberId", "ChangedAt"); // Composite key: parent + timestamp
            });
        });
        
        modelBuilder.Entity<DockEntity>(entity =>
        {
            entity.HasKey(d => d.Id);
            entity.Property(d => d.Name).IsRequired().HasMaxLength(100);
            entity.OwnsOne(d => d.Location, location =>
            {
                location.Property(l => l.Terminal).IsRequired().HasMaxLength(100);
                location.Property(l => l.Berth).IsRequired().HasMaxLength(100);
                location.Property(l => l.X).IsRequired();
                location.Property(l => l.Y).IsRequired();
                location.Property(l => l.Z).IsRequired();
            });
            entity.Property(d => d.Length).IsRequired();
            entity.Property(d => d.Depth).IsRequired();
            entity.Property(d => d.MaxDraft).IsRequired();
            entity.Property(d => d.NumberOfSTSCranes).IsRequired();
            entity.HasMany(d => d.AllowedVesselTypes)
                .WithMany();
        });

        modelBuilder.Entity<StorageAreaEntity>(entity =>
        {
            entity.HasKey(sa => sa.Id);
            entity.Property(sa => sa.Type).IsRequired();
            entity.Property(sa => sa.Location).IsRequired().HasMaxLength(200);
            entity.Property(sa => sa.MaxCapacityTEU).IsRequired();
            entity.Property(sa => sa.CurrentOccupancyTEU).IsRequired();
            entity.Property(sa => sa.ServesAllDocks).IsRequired();
            
            // Store AssociatedDocks as JSON
            entity.Property(sa => sa.AssociatedDocks)
                .HasConversion(
                    v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                    v => System.Text.Json.JsonSerializer.Deserialize<List<int>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<int>()
                )
                .HasColumnType("nvarchar(max)");
            entity.Property(sa => sa.AssociatedDocks).Metadata.SetValueComparer(new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<List<int>>(
                (c1, c2) => (c1 ?? new List<int>()).SequenceEqual(c2 ?? new List<int>()),
                c => (c ?? new List<int>()).Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
                c => (c ?? new List<int>()).ToList()
            ));
            
            // Store DistanceToDock as JSON
            entity.Property(sa => sa.DistanceToDock)
                .HasConversion(
                    v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                    v => System.Text.Json.JsonSerializer.Deserialize<Dictionary<int, double>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new Dictionary<int, double>()
                )
                .HasColumnType("nvarchar(max)");
            entity.Property(sa => sa.DistanceToDock).Metadata.SetValueComparer(new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<Dictionary<int, double>>(
                (c1, c2) => (c1 ?? new Dictionary<int, double>()).SequenceEqual(c2 ?? new Dictionary<int, double>()),
                c => (c ?? new Dictionary<int, double>()).Aggregate(0, (a, kvp) => HashCode.Combine(a, HashCode.Combine(kvp.Key.GetHashCode(), kvp.Value.GetHashCode()))),
                c => (c ?? new Dictionary<int, double>()).ToDictionary(kvp => kvp.Key, kvp => kvp.Value)
            ));
        });
    }
}