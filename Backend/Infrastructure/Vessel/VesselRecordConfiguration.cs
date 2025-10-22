namespace Infrastructure.Vessel;

using Domain.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class VesselRecordConfiguration : IEntityTypeConfiguration<VesselRecord>
{
    public void Configure(EntityTypeBuilder<VesselRecord> builder)
    {
        builder.HasKey(v => v.Id);
        builder.Property(v => v.Name).IsRequired();
        builder.Property(v => v.VesselOwner).IsRequired();
        builder.Property(v => v.VesselOperator).IsRequired();

        builder
            .Property(v => v.Id)
            .HasConversion(
                imo => imo.Value, 
                value => Imo.FromString(value))
            .ValueGeneratedNever()
            .HasColumnName("ImoNumber")
            .IsRequired();
            
        builder.OwnsOne(v => v.Measurements, measurements =>
        {
            measurements.Property(m => m.Length)
                .HasColumnName("Length");
            measurements.Property(m => m.Beam)
                .HasColumnName("Beam");
            measurements.Property(m => m.Draft)
                .HasColumnName("Draft");
        });
            
        builder.HasOne(v => v.VesselType)
            .WithMany()
            .HasForeignKey(v => v.VesselTypeId);
    }
}