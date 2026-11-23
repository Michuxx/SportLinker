import { Link } from "react-router";
import { useToast } from "../../../../../context/ToastContext";
import "./offerActionPanel.css";
import Button from "../../../../component-items/button/Button";
import { FiMessageCircle } from "react-icons/fi";
import { BsShare } from "react-icons/bs";
import { FiFlag } from "react-icons/fi";
import { FiSettings } from "react-icons/fi";
import { CgUserAdd } from "react-icons/cg";

const OfferActionPanel = ({ conversationId, openEditModal, openAddPeopleModal, isAuthor = false, isBusy = false }) => {
  const { showToast } = useToast();

  const shareOffer = async () => {
    const url = new URL(window.location.pathname, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      showToast({ severity: "success", summary: "Skopiowano link do oferty" });
    } catch {
      window.prompt("Skopiuj link do oferty", url);
    }
  };

  return (
    <div className="offer-action-panel-container">
      <h3>Akcje</h3>
      <div className="action-btn-stag">
        {conversationId > 0 && (
          <Link className="actionButton offer-chat-link" to={`/messages/conversations/${conversationId}`}>
            <FiMessageCircle size={20} /> Wyślij wiadomość
          </Link>
        )}
        <Button style="actionButton" width={100} Icon={<BsShare size={20} />} onClick={shareOffer}>
          Udostępnij
        </Button>
        <Button
          style="actionWarningButton"
          width={100}
          Icon={<FiFlag size={20} />}
        >
          Zgłoś
        </Button>
        {isAuthor && (
          <>
            <Button
              style="actionSettingsButton"
              width={100}
              Icon={<FiSettings size={20} />}
              onClick={openEditModal}
              disabled={isBusy}
            >
              Edytuj ofertę
            </Button>
            <Button
              style="actionAddPeopleButton"
              width={100}
              Icon={<CgUserAdd size={20} />}
              onClick={openAddPeopleModal}
              disabled={isBusy}
            >
              Prośby o dołączenie
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default OfferActionPanel;
