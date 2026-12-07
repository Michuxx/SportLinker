using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Database.Configurations
{
    public class NotificationConfiguration : IEntityTypeConfiguration<Notification>
    {
        public void Configure(EntityTypeBuilder<Notification> builder)
        {
            builder.HasKey(l => l.Id);

            builder.Property(o => o.CreatedAt)
                .IsRequired()
                .HasConversion(
                    value => value, value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
        }
    }
}
