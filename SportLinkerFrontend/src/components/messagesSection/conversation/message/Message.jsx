import UserProfileLink from "../../../component-items/userProfileLink/UserProfileLink";
import useDateFormat from "../../../../hooks/useDateFormat";
import Avatar from "../../../component-items/avatar/Avatar";
import "./message.css";
import MessageReadReceipts from "../messageReadReceipts/MessageReadReceipts";

const Message = ({ message, image, onRetry, disabled, readers = [], images, names }) => {
  const formattedDate = useDateFormat(message.timestamp);
  const isSystemMessage = message.messageType === "System" || message.messageType === 1;

  if (isSystemMessage) {
    return (
      <div className="system-message-wrapper">
        <div className="system-message-divider">
          <p className="system-message-text">{message.text}</p>
        </div>
        <span className="message-read-marker" data-read-message-id={message.id} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`message-wrapper ${message.isOwnMessage ? "own-message" : ""}`}
    >
      <div className="avatar-message-wrapper">
        <UserProfileLink userId={message.senderId} name={message.senderName} className="user-profile-avatar-link">
          <Avatar size={2} image={message.senderImageUrl || image} />
        </UserProfileLink>
      </div>
      <div className="message-info-wrapper">
        <p className="message-sender-name">
          <UserProfileLink userId={message.senderId} name={message.senderName}>
            {message.isOwnMessage ? "Ja" : message.senderName}
          </UserProfileLink>
        </p>
        <div className="message-content">
          <p>{message.text}</p>
          <div className="message-date">
            <span>{`${formattedDate?.date ?? ""} ${formattedDate?.time ?? ""}`}</span>
          </div>
          {message.status === "pending" && <span role="status">Wysyłanie...</span>}
          {message.status === "failed" && <div className="message-send-error" role="alert">Nie wysłano. <button type="button" onClick={onRetry} disabled={disabled}>Ponów</button></div>}
        </div>
        <span className="message-read-marker" data-read-message-id={message.id} aria-hidden="true" />
        <MessageReadReceipts readers={readers} images={images} names={names} />
      </div>
    </div>
  );
};

export default Message;
