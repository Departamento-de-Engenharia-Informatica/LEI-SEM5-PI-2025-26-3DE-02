using Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Auth;

public class ActivationTokenConfiguration : IEntityTypeConfiguration<ActivationToken>
{
    public void Configure(EntityTypeBuilder<ActivationToken> builder)
    {
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Id)
            .HasConversion(
                id => id.AsGuid(),
                value => new ActivationTokenId(value))
            .ValueGeneratedOnAdd();

        builder.Property(t => t.UserId)
            .HasConversion(
                id => id.AsGuid(),
                value => new UserId(value))
            .IsRequired();

        builder.HasIndex(t => t.UserId);

        builder.Property(t => t.Token)
            .IsRequired()
            .HasMaxLength(500);

        builder.HasIndex(t => t.Token)
            .IsUnique();

        builder.Property(t => t.ExpiresAt).IsRequired();
        builder.Property(t => t.CreatedAt).IsRequired();
        builder.Property(t => t.IsUsed).IsRequired();
        builder.Property(t => t.UsedAt);
    }
}
