using Application.Abstractions;
using Application.Abstractions.Authentication;
using Domain.Abstractions;
using Domain.Abstractions.Interfaces;
using Domain.Entities;
using Domain.Errors;

namespace Application.Users.DeleteAccount
{
    public sealed class DeleteAccountCommandHandler : ICommandHandler<DeleteAccountCommand, Result<bool>>
    {
        private readonly ICurrentUser _currentUser;
        private readonly IUserRepository _userRepository;
        private readonly IOfferRepository _offerRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IFriendshipRepository _friendshipRepository;
        private readonly IMessageRepository _messageRepository;

        public DeleteAccountCommandHandler(
            ICurrentUser currentUser, 
            IUserRepository userRepository, 
            IOfferRepository offerRepository,
            IFriendshipRepository friendshipRepository,
            IMessageRepository messageRepository,
            IUnitOfWork unitOfWork)
        {
            _currentUser = currentUser;
            _userRepository = userRepository;
            _offerRepository = offerRepository;
            _unitOfWork = unitOfWork;
            _friendshipRepository = friendshipRepository;
            _messageRepository = messageRepository;
        }

        public async Task<Result<bool>> Handle(DeleteAccountCommand command, CancellationToken cancellationToken)
        {
            var user = await _userRepository.GetUserByIdAsync(_currentUser.UserId, cancellationToken);
            if(user is null)
            {
                return Result<bool>.Failure(UserErrors.UserNotFound);
            }

            var userOffers = await _offerRepository.GetOffersByUserIdAsync(_currentUser.UserId);
            List<Offer> offers = new List<Offer>();

            foreach(var offer in userOffers)
            {
                var leaveResult = offer.LeaveOffer(_currentUser.UserId);

                if(!leaveResult.IsSuccess) return leaveResult;
                if (offer.Participants.Count <= 0)
                {
                    offers.Add(offer);
                }
            }

            var privateConversations = await _messageRepository.GetPrivateConversationsForUserAsync(user.Id, cancellationToken);

            foreach (var conversation in privateConversations)
            {
                var activeParticipants = conversation.Participants
                    .Where(p => p.LeftAt is null)
                    .ToList();

                foreach (var participant in activeParticipants)
                {
                    var leaveResult = conversation.LeaveConversation(participant.UserId);

                    if (!leaveResult.IsSuccess)
                        return leaveResult;
                }
            }

            await _offerRepository.RemoveRequestsForUserAsync(user.Id, cancellationToken);
            await _friendshipRepository.RemoveRelationshipsForUserAsync(user.Id, cancellationToken);

            _offerRepository.DeleteOffers(offers);

            await _unitOfWork.DispatchDomainEventsAsync(cancellationToken);
            _userRepository.DeleteUser(user);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return Result<bool>.Success(true);
        }
    }
}
