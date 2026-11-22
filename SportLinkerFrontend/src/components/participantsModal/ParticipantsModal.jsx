import { useEffect, useState } from "react";
import offerService from "../../api/offerService";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../utils/apiErrorHelper";
import { normalizeOfferDetails } from "../../utils/offerDetails";
import ModalBackground from "../component-items/modal/ModalBackground";
import ModalHeader from "../component-items/modal/ModalHeader";
import OfferMemberCard from "../offerPageSection/offerPageContent/offerAttendees/offerMemberCard/OfferMemberCard";
import "./participantsModal.css";

const ParticipantsModal = ({ offerId, onClose }) => {
  const { user } = useAuth();
  const [offer, setOffer] = useState(null);
  const [error, setError] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await offerService.getOfferDetails(offerId, { signal: controller.signal });
        if (!controller.signal.aborted) setOffer(normalizeOfferDetails(data));
      } catch (err) {
        if (!controller.signal.aborted) setError(getErrorMessage(err, "Nie udało się pobrać uczestników."));
      }
    };
    load();
    return () => controller.abort();
  }, [offerId]);

  const isAuthor = Boolean(user?.id && Number(user.id) === offer?.authorId);
  const removeMember = async (memberId) => {
    if (!isAuthor || memberId === offer.authorId || isRemoving) return;
    setIsRemoving(true);
    setError(null);
    try {
      await offerService.deleteParticipant(offerId, memberId);
      setOffer(current => ({
        ...current,
        members: current.members.filter(member => member.id !== memberId),
      }));
    } catch (err) {
      setError(getErrorMessage(err, "Nie udało się usunąć uczestnika."));
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <ModalBackground closeModal={() => !isRemoving && onClose()}>
      <ModalHeader title="Uczestnicy oferty" />
      {error && <p role="alert">{error}</p>}
      {!offer && !error && <p role="status">Ładowanie uczestników…</p>}
      {offer && (
        <div className="participants-wrapper">
          {offer.members.map(member => (
            <OfferMemberCard
              key={member.id}
              member={member}
              offerAuthorId={offer.authorId}
              isAuthor={isAuthor}
              isBusy={isRemoving}
              kickPlayer={removeMember}
            />
          ))}
        </div>
      )}
    </ModalBackground>
  );
};

export default ParticipantsModal;
