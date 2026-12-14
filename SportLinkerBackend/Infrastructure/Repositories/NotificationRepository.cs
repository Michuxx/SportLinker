using Domain.Entities;
using Infrastructure.Database;
using Domain.Abstractions.Interfaces;

namespace Infrastructure.Repositories
{
    public class NotificationRepository(ApplicationDbContext dbContext) : INotificationRepository
    {
        public void AddNotification(Notification notification)
        {
            dbContext.Notifications.Add(notification);
        }
    }
}
