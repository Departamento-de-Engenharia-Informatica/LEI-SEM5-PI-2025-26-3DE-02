namespace Infrastructure.StorageArea;

using Domain.StorageArea;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class StorageAreaConfiguration : IEntityTypeConfiguration<StorageArea>
{
    public void Configure(EntityTypeBuilder<StorageArea> builder)
    {
        builder.HasKey(sa => sa.Id);

        builder.Property(sa => sa.Id)
            .HasConversion(
                id => id.AsGuid(),  // Extract the Guid directly
                value => new StorageAreaId(value))
            .ValueGeneratedNever();

        builder.Property(sa => sa.Type).IsRequired();
        builder.Property(sa => sa.Location).IsRequired().HasMaxLength(200);
        builder.Property(sa => sa.MaxCapacityTEU).IsRequired();
        builder.Property(sa => sa.CurrentOccupancyTEU).IsRequired();
        builder.Property(sa => sa.ServesAllDocks).IsRequired();

        // Store AssociatedDocks as JSON
        builder.Property(sa => sa.AssociatedDocks)
            .HasConversion(
                v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                v => System.Text.Json.JsonSerializer.Deserialize<List<int>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<int>()
            )
            .HasColumnType("nvarchar(max)");
        builder.Property(sa => sa.AssociatedDocks).Metadata.SetValueComparer(new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<List<int>>(
            (c1, c2) => (c1 ?? new List<int>()).SequenceEqual(c2 ?? new List<int>()),
            c => (c ?? new List<int>()).Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
            c => (c ?? new List<int>()).ToList()
        ));

        // Store DistanceToDock as JSON
        builder.Property(sa => sa.DistanceToDock)
            .HasConversion(
                v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                v => System.Text.Json.JsonSerializer.Deserialize<Dictionary<int, double>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new Dictionary<int, double>()
            )
            .HasColumnType("nvarchar(max)");
        builder.Property(sa => sa.DistanceToDock).Metadata.SetValueComparer(new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<Dictionary<int, double>>(
            (c1, c2) => (c1 ?? new Dictionary<int, double>()).SequenceEqual(c2 ?? new Dictionary<int, double>()),
            c => (c ?? new Dictionary<int, double>()).Aggregate(0, (a, kvp) => HashCode.Combine(a, HashCode.Combine(kvp.Key.GetHashCode(), kvp.Value.GetHashCode()))),
            c => (c ?? new Dictionary<int, double>()).ToDictionary(kvp => kvp.Key, kvp => kvp.Value)
        ));
    }
}
