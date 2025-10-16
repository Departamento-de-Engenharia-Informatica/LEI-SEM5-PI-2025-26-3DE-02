using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using VesselVisitEntity = Domain.VesselVisit.VesselVisit;

namespace Infrastructure.VesselVisit;

public class VesselVisitConfiguration : IEntityTypeConfiguration<VesselVisitEntity>
{
    public void Configure(EntityTypeBuilder<VesselVisitEntity> builder)
    {
        builder.HasKey(v => v.Id);

        builder.Property(v => v.Id)
            .ValueGeneratedOnAdd();

        builder.Property(v => v.ImoNumber)
            .IsRequired()
            .HasMaxLength(11); // IMO format: "IMO XXXXXXX"

        builder.Property(v => v.EstimatedArrival)
            .IsRequired();

        builder.Property(v => v.EstimatedDeparture)
            .IsRequired();

        builder.Property(v => v.Status)
            .IsRequired()
            .HasConversion<string>();

        builder.Property(v => v.CreatedBy)
            .IsRequired();

        builder.Property(v => v.CreatedAt)
            .IsRequired();

        builder.Property(v => v.UpdatedAt)
            .IsRequired();

        // Configure CrewMembers as owned collection
        builder.OwnsMany(v => v.CrewMembers, crewBuilder =>
        {
            crewBuilder.ToTable("CrewMembers");
            
            crewBuilder.WithOwner()
                .HasForeignKey("VesselVisitId");

            crewBuilder.Property<int>("Id")
                .ValueGeneratedOnAdd();

            crewBuilder.HasKey("Id");

            crewBuilder.Property(c => c.Name)
                .IsRequired()
                .HasMaxLength(200);

            crewBuilder.Property(c => c.nationality)
                .HasColumnName("Nationality")
                .IsRequired()
                .HasMaxLength(100);
            
            crewBuilder.OwnsOne(c => c.CitizenID, citizenBuilder =>
            {
                citizenBuilder.Property(cid => cid.Value)
                    .HasColumnName("CitizenID")
                    .IsRequired()
                    .HasMaxLength(20);
            });
        });
        
        builder.OwnsMany(v => v.CargoManifests, manifestBuilder =>
        {
            manifestBuilder.ToTable("CargoManifests");
            
            manifestBuilder.WithOwner()
                .HasForeignKey("VesselVisitId");

            manifestBuilder.Property<int>("Id")
                .ValueGeneratedOnAdd();

            manifestBuilder.HasKey("Id");

            manifestBuilder.Property(m => m.ManifestType)
                .IsRequired()
                .HasConversion<string>(); // Store enum as string
            
            manifestBuilder.OwnsMany(m => m.Containers, containerBuilder =>
            {
                containerBuilder.ToTable("Containers");
                
                containerBuilder.WithOwner()
                    .HasForeignKey("CargoManifestId");

                containerBuilder.Property<int>("Id")
                    .ValueGeneratedOnAdd();

                containerBuilder.HasKey("Id");
                
                containerBuilder.OwnsOne(c => c.ContainerID, containerIdBuilder =>
                {
                    containerIdBuilder.Property(cid => cid.Value)
                        .HasColumnName("ContainerID")
                        .IsRequired()
                        .HasMaxLength(11); // ISO 6346: 3 letters + U + 6 digits + 1 check digit
                });

                containerBuilder.Property(c => c.CargoDescription)
                    .IsRequired()
                    .HasMaxLength(500);

                containerBuilder.Property(c => c.CargoType)
                    .IsRequired()
                    .HasConversion<string>(); // Store enum as string

                containerBuilder.Property(c => c.Bay)
                    .IsRequired();

                containerBuilder.Property(c => c.Row)
                    .IsRequired();

                containerBuilder.Property(c => c.Tier)
                    .IsRequired();
                
                containerBuilder.HasIndex("CargoManifestId");
            });
            
            manifestBuilder.HasIndex("VesselVisitId");
        });
        
        builder.HasIndex(v => v.ImoNumber);
        builder.HasIndex(v => v.Status);
        builder.HasIndex(v => v.CreatedBy);
        builder.HasIndex(v => v.EstimatedArrival);
        builder.HasIndex(v => v.CreatedAt);
    }
}
