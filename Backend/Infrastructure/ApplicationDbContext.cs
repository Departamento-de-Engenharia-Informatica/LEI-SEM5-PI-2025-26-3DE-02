using Domain.Staff;
using Domain.Vessel;
using Microsoft.EntityFrameworkCore;
using DockEntity = Domain.Dock.Dock;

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
    }
}