using Domain.Staff;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Staff;

public class StaffMemberConfiguration : IEntityTypeConfiguration<StaffMember>
{
    public void Configure(EntityTypeBuilder<StaffMember> builder)
    {
        builder.Property(e => e.Id)
            .HasConversion(
                id => id.Value,
                value => new Domain.Staff.StaffMemberId(value))
            .HasColumnName("Id")
            .HasColumnType("nvarchar(50)")
            .ValueGeneratedNever();

        builder.HasKey(e => e.Id);
        builder.Property(e => e.ShortName).IsRequired();
        builder.Property(e => e.Status).IsRequired();
        builder.Property(e => e.CreatedAt).IsRequired();
        builder.Property(e => e.UpdatedAt).IsRequired();
        builder.HasIndex(e => e.Id).IsUnique();

        builder.OwnsOne(e => e.Email, email =>
        {
            email.Property(em => em.Value).HasColumnName("Email").IsRequired();
        });

        builder.OwnsOne(e => e.Phone, phone =>
        {
            phone.Property(p => p.Value).HasColumnName("Phone").IsRequired();
        });

        // Map OperationalWindow as owned type storing DaysOfWeek as JSON
        builder.OwnsOne(e => e.OperationalWindow, ow =>
        {
            ow.Property(p => p.StartHour).IsRequired();
            ow.Property(p => p.EndHour).IsRequired();

            ow.Property(p => p.DaysOfWeek)
                .HasColumnName("OperationalDays")
                .HasConversion(
                    v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions?)null),
                    v => System.Text.Json.JsonSerializer.Deserialize<List<DayOfWeek>>(v, (System.Text.Json.JsonSerializerOptions?)null) ?? new List<DayOfWeek>()
                )
                .HasColumnType("nvarchar(max)");

            // Ensure EF can compare the collection correctly when using value conversion
            ow.Property(p => p.DaysOfWeek).Metadata.SetValueComparer(
                new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<IReadOnlyList<DayOfWeek>>(
                    (a, b) => (a == null && b == null) || (a != null && b != null && a.SequenceEqual(b)),
                    a => a == null ? 0 : a.Aggregate(0, (hash, d) => HashCode.Combine(hash, (int)d)),
                    a => a == null ? new List<DayOfWeek>().AsReadOnly() : a.ToList().AsReadOnly()
                )
            );
        });

        // Status change history as owned collection
        builder.OwnsMany(e => e.StatusChangeHistory, b =>
        {
            b.WithOwner().HasForeignKey("StaffMemberId");
            b.HasKey("StaffMemberId", "ChangedAt");
        });
    }
}
