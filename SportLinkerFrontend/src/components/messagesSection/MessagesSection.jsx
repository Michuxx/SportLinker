import { Navigate, useLocation, useMatch } from "react-router";
import MessagingFeedback from "./messagingFeedback/MessagingFeedback";
import ChatSidebar from "./chatSidebar/ChatSidebar";
import Conversation from "./conversation/Conversation";
import useAuth from "../../hooks/useAuth";
import useMessaging from "../../hooks/useMessaging";
import NullComponent from "../component-items/nullComponent/NullComponent";
import "./messagesSection.css";

const MessagesSection = () => {
  const { user } = useAuth();
  const { state } = useLocation();
  const match = useMatch("/messages/conversations/:conversationId?");
  const conversationId = match?.params.conversationId;
  const draftUserId = match && !conversationId ? state?.draftUserId : null;
  const messaging = useMessaging(user, match ? { conversationId, draftUserId } : undefined);
  if (!user?.id) return <NullComponent icon="🔒" title="Zaloguj się" text="Zaloguj się, aby korzystać z wiadomości." />;
  if (messaging.removedRequestedChat) return <Navigate to="/messages/conversations" replace />;
  if (draftUserId && messaging.activeChat?.id) {
    return <Navigate to={`/messages/conversations/${messaging.activeChat.id}`} replace />;
  }

  let conversation = <Conversation messaging={messaging} />;
  if (conversationId && !messaging.activeChat) {
    const status = messaging.listStatuses.conversations;
    conversation = status === "ready"
      ? <p className="chat-empty-text" role="status">Ta rozmowa jest niedostępna.</p>
      : <MessagingFeedback loading={status === "loading"} onRetry={() => messaging.reloadList("conversations")} />;
  }
  return (
    <div className="message-section-wrapper">
      <ChatSidebar messaging={messaging} />
      {conversation}
    </div>
  );
};

export default MessagesSection;
