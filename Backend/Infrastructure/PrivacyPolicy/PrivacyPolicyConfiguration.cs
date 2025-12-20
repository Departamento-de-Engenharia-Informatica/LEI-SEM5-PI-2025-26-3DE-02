using Domain.PrivacyPolicy;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.PrivacyPolicy;

public class PrivacyPolicyConfiguration : IEntityTypeConfiguration<Domain.PrivacyPolicy.PrivacyPolicy>
{
    public void Configure(EntityTypeBuilder<Domain.PrivacyPolicy.PrivacyPolicy> builder)
    {
        builder.ToTable("PrivacyPolicies");

        builder.HasKey(p => p.Id);

        builder.Property(p => p.Id)
            .HasConversion(
                id => id.AsInt(),
                value => new PrivacyPolicyId(value))
            .ValueGeneratedOnAdd();

        builder.Property(p => p.Version)
            .IsRequired();

        builder.HasIndex(p => p.Version)
            .IsUnique();

        builder.Property(p => p.Content)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(p => p.PublishedAt)
            .IsRequired();

        builder.Property(p => p.CreatedAt)
            .IsRequired();
    }
}
