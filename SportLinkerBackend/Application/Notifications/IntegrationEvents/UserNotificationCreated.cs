namespace Application.Notifications.IntegrationEvents
{
    public sealed record UserNotificationCreated(int NotificationUserId, int UserId)
    {
        public const string EventType = "UserNotificationCreated.v1";
    }
}
