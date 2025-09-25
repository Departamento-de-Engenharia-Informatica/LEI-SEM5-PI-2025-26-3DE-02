namespace Backend.Infrastructure.Persistence;

using Microsoft.EntityFrameworkCore;
using Backend.Domain.Vessels;

public class VesselTypeContext : DbContext
{
    public VesselTypeContext(DbContextOptions<VesselTypeContext> options)
     : base(options)
    {
    }

    public DbSet<VesselType> VesselTypes { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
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
    }
}