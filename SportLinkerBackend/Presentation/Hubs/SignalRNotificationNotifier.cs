using Application.Abstractions.Messaging;
using Application.Notifications.Dtos;
using Microsoft.AspNetCore.SignalR;
using System.Globalization;

namespace Presentation.Hubs
{
    public sealed class SignalRNotificationNotifier(IHubContext<ChatHub> hubContext) : INotificationNotifier
    {
        public Task NotifyAsync(
            int recipientUserId,
            NotificationDto notification,
            CancellationToken cancellationToken)
        {
            return hubContext.Clients
            .User(recipientUserId.ToString(
                CultureInfo.InvariantCulture))
            .SendAsync(
                "NotificationReceived",
                notification,
                cancellationToken);
        }
    }
}
