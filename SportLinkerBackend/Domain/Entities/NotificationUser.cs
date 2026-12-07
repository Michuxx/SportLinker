namespace Domain.Entities
{
    public class NotificationUser
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int NotificationId { get; set; }
        public bool IsRead { get; private set; }
        public User User { get; set; } = default!;
        public Notification Notification = default!;

        public void MarkAsRead() => IsRead = true;
    }
}
