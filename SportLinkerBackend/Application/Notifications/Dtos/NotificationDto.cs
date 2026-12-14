namespace Application.Notifications.Dtos
{
    public class NotificationDto
    {
        public int Id { get; init; }
        public string Content { get; init; } = default!;
        public string? LinkTo { get; init; }
        public DateTime CreatedAt { get; init; }
        public bool IsRead { get; init; }
    }
}
