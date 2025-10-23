namespace Infrastructure.Staff;

using Domain.Staff;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class QualificationConfiguration : IEntityTypeConfiguration<Qualification>
{
    public void Configure(EntityTypeBuilder<Qualification> builder)
    {
        builder.HasKey(q => q.Id);

        builder.Property(q => q.Id)
            .HasConversion(
                id => System.Guid.Parse(id.AsString()),
                value => new QualificationId(value))
            .ValueGeneratedOnAdd();

        builder.Property(q => q.Code).IsRequired();
        builder.Property(q => q.Name).IsRequired();
        builder.Property(q => q.CreatedAt).IsRequired();
        builder.Property(q => q.UpdatedAt).IsRequired();
        builder.HasIndex(q => q.Code).IsUnique();
    }
}
