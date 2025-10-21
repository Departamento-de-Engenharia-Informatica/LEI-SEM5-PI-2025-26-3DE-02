namespace Infrastructure.Vessel;

using Domain.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class VesselTypeConfiguration : IEntityTypeConfiguration<VesselType>
{
    public void Configure(EntityTypeBuilder<VesselType> builder)
    {
        builder.HasKey(v => v.Id);
        builder.Property(v => v.Name).IsRequired();
        builder.Property(v => v.Description).IsRequired();
        builder.Property(v => v.Capacity).IsRequired();
            
        builder.Property(v => v.Id)
            .HasConversion(
                id => id.AsInt(),
                value => new VesselTypeId(value))
            .ValueGeneratedOnAdd();

        builder.OwnsOne(v => v.Dimensions, dimensions =>
        {
            dimensions.Property(d => d.MaxNumberOfRows)
                .HasColumnName("MaxNumberOfRows");
            dimensions.Property(d => d.MaxNumberOfBays)
                .HasColumnName("MaxNumberOfBays");
            dimensions.Property(d => d.MaxNumberOfTiers)
                .HasColumnName("MaxNumberOfTiers");
        });
            
        builder.OwnsOne(v => v.Measurements, measurements =>
        {
            measurements.Property(m => m.Length)
                .HasColumnName("Length");
            measurements.Property(m => m.Beam)
                .HasColumnName("Beam");
            measurements.Property(m => m.Draft)
                .HasColumnName("Draft");
        });
    }
}