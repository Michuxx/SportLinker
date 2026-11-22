import { Link } from "react-router";
import { useState } from "react";
import UserProfileLink from "../../component-items/userProfileLink/UserProfileLink";
import useLastActive from "../../../hooks/useLastActive";
import OnlineAvatar from "../../component-items/avatar/OnlineAvatar";
import Button from "../../component-items/button/Button";
import ModalBackground from "../../component-items/modal/ModalBackground";
import ParticipantsModal from "../../participantsModal/ParticipantsModal";
import { FiRefreshCw, FiUsers } from "react-icons/fi";
import ConversationActions from "./conversationActions/ConversationActions";
import "./conversation.css";

const ConversationHeader = ({
  chatUser,
  images = {},
  onRefresh,
  onDeleteHistory,
  canDeleteHistory,
  isBusy,
}) => {
  const [showParticipants, setShowParticipants] = useState(false);
  const profileUserId =
    chatUser.type === "private" ? chatUser.recipientUserId : null;
  const offerPath =
    chatUser.type === "group" && chatUser.relatedOfferId > 0
      ? `/offer/${chatUser.relatedOfferId}`
      : null;
  const HeaderInfo = offerPath ? Link : "div";
  const lastActive = useLastActive(chatUser.lastTimeOnline);
  const status =
    chatUser.type === "group"
      ? "Rozmowa grupowa"
      : chatUser.isOnline
        ? "Online"
        : (lastActive ?? "Rozmowa prywatna");
  return (
    <div className="conversation-header-wrapper">
      <HeaderInfo
        to={offerPath ?? undefined}
        className={
          offerPath
            ? "avatar-info-wrapper user-profile-link"
            : "avatar-info-wrapper"
        }
      >
        <UserProfileLink
          userId={profileUserId}
          name={chatUser.name}
          className="user-profile-avatar-link"
        >
          <OnlineAvatar
            size={3}
            isOnline={chatUser.isOnline}
            image={
              chatUser.imageUrl ||
              (chatUser.type === "private"
                ? images[chatUser.recipientUserId]
                : null)
            }
          />
        </UserProfileLink>
        <div className="user-info-header-wrapper">
          <h3>
            <UserProfileLink userId={profileUserId} name={chatUser.name}>
              {chatUser.type === "group" ? "Grupa: " : ""}
              {chatUser.name}
            </UserProfileLink>
          </h3>
          <span>{status}</span>
        </div>
      </HeaderInfo>
      <div className="conversation-btn-wrapper">
        {chatUser.participants?.length > 0 && (
          <Button
            style="popupSettingsButton"
            Icon={<FiUsers />}
            onClick={() => setShowParticipants(true)}
          >
            Uczestnicy
          </Button>
        )}
        {chatUser.id && (
          <>
            <Button
              style="popupSettingsButton"
              Icon={<FiRefreshCw />}
              onClick={onRefresh}
              disabled={isBusy}
            >
              Odśwież
            </Button>
            {canDeleteHistory && (
              <ConversationActions
                onDelete={onDeleteHistory}
                disabled={isBusy}
              />
            )}
          </>
        )}
      </div>
      {showParticipants && (
        <ModalBackground closeModal={() => setShowParticipants(false)}>
          <ParticipantsModal participants={chatUser.participants} />
        </ModalBackground>
      )}
    </div>
  );
};
export default ConversationHeader;
