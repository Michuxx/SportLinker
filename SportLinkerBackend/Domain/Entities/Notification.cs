namespace Domain.Entities
{
    public class Notification
    {
        public int Id { get; set; }
        public string Content { get; set; } = default!;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? LinkTo { get; set; }
        public ICollection<NotificationUser> NotificationUsers = new List<NotificationUser>();

        public static Notification CreateNotification(string content, string? LinkTo = null)
        {
            return new Notification
            {
                Content = content,
                LinkTo = LinkTo
            };
        }
    }
}
