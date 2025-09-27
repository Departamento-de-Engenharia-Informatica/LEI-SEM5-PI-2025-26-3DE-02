namespace Backend.Infrastructure.Persistence;

using Microsoft.EntityFrameworkCore;
using Backend.Domain.Entities.Vessels;
using Backend.Domain.Staff;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<VesselType> VesselTypes { get; set; } = null!;
    public DbSet<StaffMember> StaffMembers { get; set; } = null!;
    public DbSet<Qualification> Qualifications { get; set; } = null!;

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

            modelBuilder.Entity<VesselType>().HasData(
                new {
                    Id = 1,
                    Name = "Container Ship",
                    Description = "A large ship designed to carry containers.",
                    Capacity = 20000,
                    MaxNumberOfRows = 24,
                    MaxNumberOfBays = 12,
                    MaxNumberOfTiers = 10
                },
                new {
                    Id = 2,
                    Name = "Bulk Carrier",
                    Description = "A ship designed to transport unpackaged bulk cargo.",
                    Capacity = 50000,
                    MaxNumberOfRows = 20,
                    MaxNumberOfBays = 10,
                    MaxNumberOfTiers = 8
                },
                new {
                    Id = 3,
                    Name = "Tanker",
                    Description = "A ship designed to transport liquid cargo.",
                    Capacity = 30000,
                    MaxNumberOfRows = 18,
                    MaxNumberOfBays = 9,
                    MaxNumberOfTiers = 7
                },
                new {
                    Id = 4,
                    Name = "Tanker 2.0",
                    Description = "A ship designed to transport solid cargo.",
                    Capacity = 30000,
                    MaxNumberOfRows = 18,
                    MaxNumberOfBays = 9,
                    MaxNumberOfTiers = 7
                }
            );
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
                // TODO: Map collections (Qualifications) if needed
            });
        }
}