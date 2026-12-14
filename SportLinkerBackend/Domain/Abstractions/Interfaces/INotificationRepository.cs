using Domain.Entities;

namespace Domain.Abstractions.Interfaces
{
    public interface INotificationRepository
    {
        void AddNotification(Notification notification);
    }
}
