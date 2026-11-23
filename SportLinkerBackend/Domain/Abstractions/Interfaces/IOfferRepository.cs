using Domain.Entities;

namespace Domain.Abstractions.Interfaces
{
    public interface IOfferRepository
    {
        void AddOffer(Offer offer);
        Task<Offer?> GetOfferByIdAsync(int offerId);
        void DeleteOffer(Offer offer);
        Task<List<Offer>> GetOffersByUserIdAsync(int userId);
        void DeleteOffers(List<Offer> offers);
        Task RemoveRequestsForUserAsync(int userId, CancellationToken cancellationToken);
    }
}
