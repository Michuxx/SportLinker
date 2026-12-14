using Application.Abstractions.Messaging;
using Application.Notifications.Dtos;
using Application.Notifications.IntegrationEvents;
using Infrastructure.Database;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Messaging.RabbitMq
{
    public sealed class UserNotificationCreatedDispatcher(ApplicationDbContext dbContext, INotificationNotifier notifier)
    {
        public async Task DispatchAsync(
        UserNotificationCreated integrationEvent,
        CancellationToken cancellationToken)
        {
            var notification = await dbContext.NotificationUsers
                .AsNoTracking()
                .Where(n =>
                    n.Id == integrationEvent.NotificationUserId &&
                    n.UserId == integrationEvent.UserId)
                .Select(n => new NotificationDto
                {
                    Id = n.Id,
                    Content = n.Notification.Content,
                    LinkTo = n.Notification.LinkTo,
                    CreatedAt = DateTime.SpecifyKind(
                        n.Notification.CreatedAt,
                        DateTimeKind.Utc),
                    IsRead = n.IsRead
                })
                .SingleOrDefaultAsync(cancellationToken);

            if (notification is null)
            {
                return;
            }

            await notifier.NotifyAsync(
                integrationEvent.UserId,
                notification,
                cancellationToken);
        }
    }
}
