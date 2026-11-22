using Application.Abstractions.Events;
using Domain.Abstractions.Interfaces;
using Domain.Events;
using MediatR;

namespace Application.Messages.Events
{
    public sealed class JoinToConversationHandler(IMessageRepository messageRepository, IUserRepository userRepository) : INotificationHandler<DomainEventNotification>
    {
        public async Task Handle(DomainEventNotification notification, CancellationToken cancellationToken)
        {
            if (notification.Event is not ParticipantJoined joined)
            {
                return;
            }

            var conversation = await messageRepository.GetConversationByOfferIdAsync(joined.OfferId, cancellationToken);
            if (conversation == null)
            {
                throw new InvalidOperationException($"Nie znaleziono rozmowy dla oferty {joined.OfferId}.");
            }

            var result = conversation.AddParticipant(joined.UserId);
            if (!result.IsSuccess)
            {
                throw new InvalidOperationException(result.Error.Message);
            }

            var user = await userRepository.GetUserByIdAsync(joined.UserId, cancellationToken);
            if(user is null)
            {
                throw new InvalidOperationException($"Nie znaleziono użytkownika o id {joined.UserId}.");
            }

            conversation.AddSystemMessage($"{user.PersonalData.Name} dołączył(a) do oferty.");

            return;
        }
    }
}
