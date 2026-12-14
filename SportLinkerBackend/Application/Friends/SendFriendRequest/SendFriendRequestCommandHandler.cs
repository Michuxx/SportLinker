using Application.Abstractions;
using Application.Abstractions.Authentication;
using Domain.Abstractions;
using Domain.Abstractions.Interfaces;
using Domain.Entities;
using Domain.Errors;

namespace Application.Friends.SendFriendRequest
{
    public sealed class SendFriendRequestCommandHandler : ICommandHandler<SendFriendRequestCommand, Result<int>>
    {
        private readonly IFriendshipRepository _friendshipRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly INotificationRepository _notificationRepository;
        private readonly IUserRepository _userRepository;

        public SendFriendRequestCommandHandler(
            IFriendshipRepository friendshipRepository, 
            IUnitOfWork unitOfWork, 
            ICurrentUser currentUser, 
            INotificationRepository notificationRepository,
            IUserRepository userRepository)
        {
            _friendshipRepository = friendshipRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _notificationRepository = notificationRepository;
            _userRepository = userRepository;
        }

        public async Task<Result<int>> Handle(SendFriendRequestCommand request, CancellationToken cancellationToken)
        {
            var senderId = _currentUser.UserId;
            if (senderId == request.ReceiverId)
            {
                return Result<int>.Failure(FriendshipErrors.SameUser);
            }

            var existingFriendship = await _friendshipRepository.GetBetweenAsync(senderId, request.ReceiverId, cancellationToken);

            if (existingFriendship != null)
            {
                return Result<int>.Failure(FriendshipErrors.AlreadyFriends);
            }

            var existingFriendRequest = await _friendshipRepository.GetFriendRequestByReceiverIdAsync(request.ReceiverId, senderId, cancellationToken);

            if (existingFriendRequest != null)
            {
                return Result<int>.Failure(FriendshipErrors.FriendRequestAlreadySent);
            }
            var friendRequest = FriendRequest.Create(senderId, request.ReceiverId); 

            _friendshipRepository.AddFriendRequest(friendRequest);
            await SendNotification(senderId, request.ReceiverId, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return Result<int>.Success(friendRequest.Id);
        }

        private async Task<Result<bool>> SendNotification(int senderId, int receiverId, CancellationToken cancellationToken)
        {
            var senderName = await _userRepository.GetUserNameAsync(senderId, cancellationToken);
            if (senderName is null)
            {
                return Result<bool>.Failure(UserErrors.UserNotFound);
            }

            var notification = Notification.CreateNotification(
                $"Nowe zaproszenie do znajomych od: {senderName}.",
                "/profile/friendInvitations");

            notification.NotificationUsers.Add(new NotificationUser
            {
                UserId = receiverId
            });

            _notificationRepository.AddNotification(notification);
            return Result<bool>.Success(true);
        }
    }
}
