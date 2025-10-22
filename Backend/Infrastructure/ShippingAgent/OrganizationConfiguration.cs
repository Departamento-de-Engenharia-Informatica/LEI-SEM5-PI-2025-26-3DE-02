using Domain.ShippingAgent;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.ShippingAgent;

public class OrganizationConfiguration : IEntityTypeConfiguration<Organization>
{
    public void Configure(EntityTypeBuilder<Organization> builder)
    {
        builder.HasKey(o => o.Id);
            
        builder.Property(o => o.Id)
            .HasConversion(
                id => id.Value,
                value => new OrganizationId(value))
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(o => o.LegalName).IsRequired();
        builder.Property(o => o.AlternativeName).IsRequired();
        
        builder.OwnsOne(o => o.Address, address =>
        {
            address.Property(a => a.Street).HasColumnName("Street").IsRequired();
            address.Property(a => a.City).HasColumnName("City").IsRequired();
            address.Property(a => a.Country).HasColumnName("Country").IsRequired();
        });

        builder.OwnsOne(o => o.TaxNumber, tax =>
        {
            tax.Property(t => t.Value)
                .HasColumnName("TaxNumber")
                .IsRequired();
        });

        builder.HasMany(o => o.Representatives)
            .WithOne(r => r.ShippingAgentOrganization)
            .HasForeignKey(r => r.ShippingAgentOrganizationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}