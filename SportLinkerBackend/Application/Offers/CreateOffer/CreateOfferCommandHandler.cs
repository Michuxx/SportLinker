using Application.Abstractions;
using Application.Abstractions.Authentication;
using Application.Offers.Dtos;
using Domain.Abstractions;
using Domain.Abstractions.Interfaces;
using Domain.Entities;
using Domain.Enums;
using Domain.Errors;

namespace Application.Offers.CreateOffer
{
    internal sealed class CreateOfferCommandHandler : ICommandHandler<CreateOfferCommand, Result<CreatedOfferDto>>
    {
        private readonly IOfferRepository _offerRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly IUserRepository _userRepository;
        public CreateOfferCommandHandler(IOfferRepository offerRepository, IUnitOfWork unitOfWork, ICurrentUser currentUser, IUserRepository userRepository)
        {
            _offerRepository = offerRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _userRepository = userRepository;
        }
        public async Task<Result<CreatedOfferDto>> Handle(CreateOfferCommand command, CancellationToken cancellationToken)
        {
            var authorId = _currentUser.UserId;
            var authorName = await _userRepository.GetUserNameAsync(authorId, cancellationToken);
            if (authorName is null)
                return Result<CreatedOfferDto>.Failure(UserErrors.UserNotFound);

            LevelEnum level = Enum.Parse<LevelEnum>(command.Level, ignoreCase: true);
            ModeEnum mode = Enum.Parse<ModeEnum>(command.Mode, ignoreCase: true);
            DateTime parsedDate = command.Date.UtcDateTime;

            Location location = new Location(command.Location.Lat, command.Location.Long, command.Location.Country, command.Location.State, command.Location.City, command.Location.Name, command.Location.Street, command.Location.HouseNumber, command.Location.Type);

            var offer = Offer.CreateOffer(command.Title, command.Description, level, parsedDate, command.MaxParticipants, mode, command.SportId, location, authorId);
            _offerRepository.AddOffer(offer);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return Result<CreatedOfferDto>.Success(new CreatedOfferDto(offer.Id, authorName));
        }
    }
}
