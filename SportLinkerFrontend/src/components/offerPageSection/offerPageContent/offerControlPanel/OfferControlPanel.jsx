import OfferActionPanel from "./offerActionPanel/OfferActionPanel";
import "./offerControlPanel.css";
import OfferInfoPanel from "./offerInfoPanel/OfferInfoPanel";

const OfferControlPanel = ({
  creationDate,
  conversationId,
  status,
  openSlots,
  openEditModal,
  openAddPeopleModal,
  isAuthor = false,
  isBusy = false,
}) => {
  return (
    <div className="offer-control-panel-container">
      <OfferActionPanel
        conversationId={conversationId}
        openEditModal={openEditModal}
        openAddPeopleModal={openAddPeopleModal}
        isAuthor={isAuthor}
        isBusy={isBusy}
      />
      <OfferInfoPanel
        creationDate={creationDate}
        status={status}
        openSlots={openSlots}
      />
    </div>
  );
};

export default OfferControlPanel;
