using Domain.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Auth;

public class UserCredentialConfiguration : IEntityTypeConfiguration<UserCredential>
{
    public void Configure(EntityTypeBuilder<UserCredential> builder)
    {
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id)
            .HasConversion(
                id => id.AsGuid(),
                value => new UserCredentialId(value))
            .ValueGeneratedNever();

        builder.Property(c => c.UserId)
            .HasConversion(
                id => id.AsGuid(),
                value => new UserId(value))
            .IsRequired();

        builder.Property(c => c.Provider)
            .HasConversion<string>()
            .IsRequired();

        builder.Property(c => c.ExternalId)
            .HasMaxLength(500);

        builder.Property(c => c.PasswordHash)
            .HasMaxLength(500);

        builder.Property(c => c.CreatedAt)
            .IsRequired();

        builder.Property(c => c.UpdatedAt)
            .IsRequired();

        builder.HasIndex(c => new { c.Provider, c.ExternalId })
            .IsUnique()
            .HasFilter("[ExternalId] IS NOT NULL AND [ExternalId] != ''");

        builder.HasIndex(c => c.UserId);
    }
}
