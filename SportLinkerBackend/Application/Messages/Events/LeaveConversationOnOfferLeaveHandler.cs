using Application.Abstractions.Events;
using Domain.Abstractions.Interfaces;
using Domain.Events;
using MediatR;

namespace Application.Messages.Events
{
    public sealed class LeaveConversationOnOfferLeaveHandler(IMessageRepository messageRepository, IUserRepository userRepository) : INotificationHandler<DomainEventNotification>
    {
        public async Task Handle(DomainEventNotification notification, CancellationToken cancellationToken)
        {
            if (notification.Event is not OfferLeave offerLeave)
            {
                return;
            }
            var conversation = await messageRepository.GetConversationByOfferIdAsync(offerLeave.OfferId, cancellationToken);

            if (conversation == null)
            {
                throw new InvalidOperationException($"Nie znaleziono rozmowy dla oferty {offerLeave.OfferId}.");
            }
            var result = conversation.LeaveConversation(offerLeave.UserId);

            if (!result.IsSuccess)
            {
                throw new InvalidOperationException(result.Error.Message);
            }

            var user = await userRepository.GetUserByIdAsync(offerLeave.UserId, cancellationToken);

            if (user is null)
            {
                throw new InvalidOperationException($"Nie znaleziono użytkownika o id {offerLeave.UserId}.");
            }
            conversation.AddSystemMessage($"{user.PersonalData.Name} opuścił(a) ofertę.");

            if (offerLeave.NewAuthorId is not null)
            {
                var newAuthor = await userRepository.GetUserByIdAsync(offerLeave.NewAuthorId.Value, cancellationToken);

                if (newAuthor is null)
                {
                    throw new InvalidOperationException($"Nie znaleziono użytkownika o id {offerLeave.NewAuthorId}.");
                }

                conversation.AddSystemMessage($"Poprzedni organizator opuścił ofertę. Nowym organizatorem zostaje {newAuthor.PersonalData.Name}.");
            }
            return;
        }
    }
}
