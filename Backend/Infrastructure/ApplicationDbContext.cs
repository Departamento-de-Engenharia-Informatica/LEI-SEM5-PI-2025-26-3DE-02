using Domain.Staff;
using Domain.Vessel;
using Domain.Resource;
using Microsoft.EntityFrameworkCore;
using DockEntity = Domain.Dock.Dock;
using Domain.ShippingAgent;
using StorageAreaEntity = Domain.StorageArea.StorageArea;
using ResourceEntity = Domain.Resource.Resource;
using VesselVisitEntity = Domain.VesselVisit.VesselVisit;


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
    public DbSet<Representative> Representatives { get; set; } = null!;
    public DbSet<Organization> Organizations { get; set; } = null!;
    public DbSet<StorageAreaEntity> StorageAreas { get; set; } = null!;
    public DbSet<ResourceEntity> Resources { get; set; } = null!;
    public DbSet<VesselVisitEntity> VesselVisits { get; set; } = null!;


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
            
            entity.Property(v => v.Id)
                .HasConversion(
                    id => id.AsInt(),
                    value => new VesselTypeId(value))
                .ValueGeneratedOnAdd();

            entity.OwnsOne(v => v.Dimensions, dimensions =>
            {
                dimensions.Property(d => d.MaxNumberOfRows)
                    .HasColumnName("MaxNumberOfRows");
                dimensions.Property(d => d.MaxNumberOfBays)
                    .HasColumnName("MaxNumberOfBays");
                dimensions.Property(d => d.MaxNumberOfTiers)
                    .HasColumnName("MaxNumberOfTiers");
            });
            
            entity.OwnsOne(v => v.Measurements, measurements =>
            {
                measurements.Property(m => m.Length)
                    .HasColumnName("Length");
                measurements.Property(m => m.Beam)
                    .HasColumnName("Beam");
                measurements.Property(m => m.Draft)
                    .HasColumnName("Draft");
            });
        });

        modelBuilder.Entity<VesselRecord>(entity =>
        {
            entity.HasKey(v => v.Id);
            entity.Property(v => v.Name).IsRequired();
            entity.Property(v => v.VesselOwner).IsRequired();
            entity.Property(v => v.VesselOperator).IsRequired();

            entity
                .Property(v => v.Id)
                .HasConversion(
                    imo => imo.Value, 
                    value => Imo.FromString(value))
                .ValueGeneratedNever()
                .HasColumnName("ImoNumber")
                .IsRequired();
            
            entity.OwnsOne(v => v.Measurements, measurements =>
            {
                measurements.Property(m => m.Length)
                    .HasColumnName("Length");
                measurements.Property(m => m.Beam)
                    .HasColumnName("Beam");
                measurements.Property(m => m.Draft)
                    .HasColumnName("Draft");
            });
            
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
            
            entity.OwnsOne(e => e.Email, email =>
            {
                email.Property(em => em.Value).HasColumnName("Email").IsRequired();
            });
            
            entity.OwnsOne(e => e.Phone, phone =>
            {
                phone.Property(p => p.Value).HasColumnName("Phone").IsRequired();
            });
            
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
        
        modelBuilder.Entity<Organization>(entity =>
        {
            entity.HasKey(o => o.Id);
            
            entity.Property(o => o.Id)
                .HasConversion(
                    id => id.Value,
                    value => new OrganizationId(value))
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(o => o.LegalName).IsRequired();
            entity.Property(o => o.AlternativeName).IsRequired();

            // Value Objects
            entity.OwnsOne(o => o.Address, address =>
            {
                address.Property(a => a.Street).HasColumnName("Street").IsRequired();
                address.Property(a => a.City).HasColumnName("City").IsRequired();
                address.Property(a => a.Country).HasColumnName("Country").IsRequired();
            });

            entity.OwnsOne(o => o.TaxNumber, tax =>
            {
                tax.Property(t => t.Value)
                    .HasColumnName("TaxNumber")
                    .IsRequired();
            });

            entity.HasMany(o => o.Representatives)
                .WithOne(r => r.ShippingAgentOrganization)
                .HasForeignKey(r => r.ShippingAgentOrganizationId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // === Shipping Agent: Representative ===
        modelBuilder.Entity<Representative>(entity =>
        {
            entity.HasKey(r => r.Id);
            
            entity.Property(r => r.Id)
                .HasConversion(
                    id => id.AsInt(),
                    value => new CitizenId(value))
                .IsRequired();
            
            entity.Property(r => r.Name).IsRequired();
            entity.Property(r => r.Nationality).IsRequired();
            entity.Property(r => r.Status).IsRequired();
                
            entity.Property(r => r.ShippingAgentOrganizationId)
                .HasConversion(
                    id => id != null ? id.Value : null,
                    value => value != null ? new OrganizationId(value) : null)
                .HasMaxLength(50)
                .IsRequired(false);

            entity.OwnsOne(r => r.Email, email =>
            {
                email.Property(e => e.Value).HasColumnName("Email").IsRequired();
            });

            entity.OwnsOne(r => r.PhoneNumber, phone =>
            {
                phone.Property(p => p.Value).HasColumnName("PhoneNumber").IsRequired();
            });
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

        modelBuilder.Entity<ResourceEntity>(entity =>
        {
            entity.HasKey(r => r.Id);
            
            entity.Property(r => r.Id)
                .HasConversion(
                    id => id.AsInt(),
                    value => new ResourceId(value))
                .ValueGeneratedOnAdd();
            
            entity.OwnsOne(r => r.Code, code =>
            {
                code.Property(c => c.Value)
                    .HasColumnName("Code")
                    .IsRequired()
                    .HasMaxLength(50);
                
                code.HasIndex(c => c.Value)
                    .IsUnique()
                    .HasDatabaseName("IX_Resources_Code");
            });
            
            entity.Property(r => r.Description).IsRequired().HasMaxLength(500);
            entity.Property(r => r.Kind).IsRequired();
            entity.Property(r => r.AssignedArea).HasMaxLength(200);
            entity.Property(r => r.Status).IsRequired();
            entity.Property(r => r.CreatedAt).IsRequired();
            entity.Property(r => r.UpdatedAt).IsRequired();
            
            entity.OwnsOne(r => r.SetupTime, setupTime =>
            {
                setupTime.Property(s => s.Minutes)
                    .HasColumnName("SetupTimeMinutes")
                    .IsRequired();
            });
            
            // Store OperationalCapacity as JSON string
            entity.Property(r => r.OperationalCapacity)
                .HasConversion(
                    v => SerializeOperationalCapacity(v),
                    v => DeserializeOperationalCapacity(v)
                )
                .HasColumnName("OperationalCapacity")
                .HasColumnType("nvarchar(500)")
                .IsRequired();
            
            entity.Property(r => r.RequiredQualificationCodes)
                .HasColumnName("RequiredQualificationCodes")
                .HasConversion(
                    v => v.Count > 0 ? string.Join(",", v) : "",
                    v => string.IsNullOrWhiteSpace(v) ? new List<string>() : v.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList()
                ).Metadata.SetValueComparer(new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<List<string>>(
                    (c1, c2) => (c1 ?? new List<string>()).SequenceEqual(c2 ?? new List<string>()),
                    c => (c ?? new List<string>()).Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
                    c => (c ?? new List<string>()).ToList()
                ));
        });
        
        modelBuilder.ApplyConfiguration(new VesselVisit.VesselVisitConfiguration());
    }

    private static string SerializeOperationalCapacity(OperationalCapacity capacity)
    {
        object data;
        string type;

        if (capacity is CraneCapacity crane)
        {
            type = "CraneCapacity";
            data = new { crane.ContainersPerHour };
        }
        else if (capacity is TruckCapacity truck)
        {
            type = "TruckCapacity";
            data = new { truck.ContainersPerTrip, truck.AverageSpeedKmPerHour };
        }
        else if (capacity is GenericCapacity generic)
        {
            type = "GenericCapacity";
            data = new { generic.Description };
        }
        else
        {
            throw new InvalidOperationException($"Unknown capacity type: {capacity.GetType().Name}");
        }

        return System.Text.Json.JsonSerializer.Serialize(new
        {
            Type = type,
            Data = data
        });
    }

    private static OperationalCapacity DeserializeOperationalCapacity(string json)
    {
        using var doc = System.Text.Json.JsonDocument.Parse(json);
        var root = doc.RootElement;
        var type = root.GetProperty("Type").GetString();
        var data = root.GetProperty("Data");

        return type switch
        {
            "CraneCapacity" => new CraneCapacity(data.GetProperty("ContainersPerHour").GetInt32()),
            "TruckCapacity" => new TruckCapacity(
                data.GetProperty("ContainersPerTrip").GetInt32(),
                data.GetProperty("AverageSpeedKmPerHour").GetInt32()),
            "GenericCapacity" => new GenericCapacity(data.GetProperty("Description").GetString()!),
            _ => throw new InvalidOperationException($"Unknown capacity type: {type}")
        };
    }
}

