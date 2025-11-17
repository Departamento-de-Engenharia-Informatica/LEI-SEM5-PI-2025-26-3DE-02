using Domain.ShippingAgent;
using Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.ShippingAgent;

public class RepresentativeConfiguration : IEntityTypeConfiguration<Representative>
{
    public void Configure(EntityTypeBuilder<Representative> builder)
    {
        builder.HasKey(r => r.Id);
            
        builder.Property(r => r.Id)
            .HasConversion(
                id => id.AsInt(),
                value => new CitizenId(value))
            .IsRequired();
            
        builder.Property(r => r.Name).IsRequired();
        builder.Property(r => r.Nationality).IsRequired();
        builder.Property(r => r.Status).IsRequired();
        
        builder.Property(r => r.UserId)
            .HasConversion(
                id => id != null ? id.AsGuid() : (Guid?)null,
                value => value != null ? new UserId(value.Value) : null)
            .IsRequired(false);
                
        builder.Property(r => r.ShippingAgentOrganizationId)
            .HasConversion(
                id => id != null ? id.Value : null,
                value => value != null ? new OrganizationId(value) : null)
            .HasMaxLength(50)
            .IsRequired(false);

        builder.OwnsOne(r => r.Email, email =>
        {
            email.Property(e => e.Value).HasColumnName("Email").IsRequired();
        });

        builder.OwnsOne(r => r.PhoneNumber, phone =>
        {
            phone.Property(p => p.Value).HasColumnName("PhoneNumber").IsRequired();
        });
    }
}