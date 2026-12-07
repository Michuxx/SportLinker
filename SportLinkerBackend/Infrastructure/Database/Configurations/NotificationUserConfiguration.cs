using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Database.Configurations
{
    public class NotificationUserConfiguration : IEntityTypeConfiguration<NotificationUser>
    {
        public void Configure(EntityTypeBuilder<NotificationUser> builder)
        {
            builder.HasKey(l => l.Id);

            builder.HasOne(x => x.Notification)
                .WithMany(x => x.NotificationUsers)
                .HasForeignKey(x => x.NotificationId);

            builder.HasOne(x => x.User)
                .WithMany(x => x.NotificationUsers)
                .HasForeignKey(x => x.UserId);

            builder.HasIndex(x => new { x.UserId, x.NotificationId }).IsUnique();
        }
    }
}
