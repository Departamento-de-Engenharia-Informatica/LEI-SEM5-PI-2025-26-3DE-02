using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Domain.VesselVisit;
using VesselVisitEntity = Domain.VesselVisit.VesselVisit;

namespace Infrastructure.VesselVisit;

public class VesselVisitConfiguration : IEntityTypeConfiguration<VesselVisitEntity>
{
    public void Configure(EntityTypeBuilder<VesselVisitEntity> builder)
    {
        builder.HasKey(v => v.Id);

        builder.Property(v => v.Id)
            .HasConversion(
                id => id.AsInt(),
                value => new VesselVisitId(value))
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

        builder.Property(v => v.AssignedDockId)
            .IsRequired(false); // Nullable

        builder.Property(v => v.RejectionReason)
            .IsRequired(false) // Nullable
            .HasMaxLength(1000);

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

            crewBuilder.Property(c => c.Nationality)
                .IsRequired()
                .HasMaxLength(100);
            
            crewBuilder.Property(c => c.CitizenId)
                .HasConversion(
                    v => v.Value,
                    v => new CitizenID(v))
                .HasColumnName("CitizenID")
                .IsRequired()
                .HasMaxLength(20);
        });
        
        builder.OwnsMany(v => v.CargoManifests, manifestBuilder =>
        {
            manifestBuilder.ToTable("CargoManifests");
            
            manifestBuilder.WithOwner()
                .HasForeignKey("VesselVisitId");

            manifestBuilder.Property(m => m.Id)
                .HasConversion(
                    id => id.AsInt(),
                    value => new CargoManifestId(value))
                .ValueGeneratedOnAdd();

            manifestBuilder.HasKey(m => m.Id);

            manifestBuilder.Property(m => m.ManifestType)
                .IsRequired()
                .HasConversion<string>(); // Store enum as string
            
            manifestBuilder.OwnsMany(m => m.Containers, containerBuilder =>
            {
                containerBuilder.ToTable("Containers");
                
                containerBuilder.WithOwner()
                    .HasForeignKey("CargoManifestId");

                containerBuilder.Property(c => c.Id)
                    .HasConversion(
                        id => id.AsInt(),
                        value => new ContainerEntityId(value))
                    .ValueGeneratedOnAdd();

                containerBuilder.HasKey(c => c.Id);
                
                containerBuilder.Property(c => c.ContainerID)
                    .HasConversion(
                        cid => cid.Value,
                        value => new ContainerID(value))
                    .HasColumnName("ContainerID")
                    .IsRequired()
                    .HasMaxLength(11); // ISO 6346: 3 letters + U + 6 digits + 1 check digit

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
        
        // Configure DecisionLog as owned collection
        builder.OwnsMany(v => v.DecisionLog, decisionBuilder =>
        {
            decisionBuilder.ToTable("VesselVisitDecisions");
            
            decisionBuilder.WithOwner()
                .HasForeignKey("VesselVisitId");

            decisionBuilder.Property(d => d.Id)
                .HasConversion(
                    id => id.AsInt(),
                    value => new VesselVisitDecisionId(value))
                .ValueGeneratedOnAdd();

            decisionBuilder.HasKey(d => d.Id);

            decisionBuilder.Property(d => d.DecisionType)
                .IsRequired()
                .HasConversion<string>();

            decisionBuilder.Property(d => d.OfficerId)
                .IsRequired();

            decisionBuilder.Property(d => d.AssignedDockId)
                .IsRequired(false);

            decisionBuilder.Property(d => d.RejectionReason)
                .IsRequired(false)
                .HasMaxLength(1000);

            decisionBuilder.Property(d => d.DecisionTimestamp)
                .IsRequired();
            
            decisionBuilder.HasIndex("VesselVisitId");
        });

        builder.HasIndex(v => v.ImoNumber);
        builder.HasIndex(v => v.Status);
        builder.HasIndex(v => v.CreatedBy);
    }
}
