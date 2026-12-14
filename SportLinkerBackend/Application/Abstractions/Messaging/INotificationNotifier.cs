using Application.Notifications.Dtos;

namespace Application.Abstractions.Messaging
{
    public interface INotificationNotifier
    {
        Task NotifyAsync(
        int recipientUserId,
        NotificationDto notification,
        CancellationToken cancellationToken);
    }
}
