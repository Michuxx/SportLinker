import { Navigate, Route, Routes } from "react-router";
import Home from "./components/Pages/Home";
import Profile from "./components/Pages/Profile";
import UserInfo from "./components/userPanelSection/userProfileContent/userInfo/UserInfo";
import ForeignInvitations from "./components/userPanelSection/userProfileContent/foreignInvitations/ForeignInvitations";
import OfferStatuses from "./components/userPanelSection/userProfileContent/offerStatuses/OfferStatuses";
import JoinedOffers from "./components/userPanelSection/userProfileContent/joinedOffers/JoinedOffers";
import Offer from "./components/Pages/Offer";
import Settings from "./components/Pages/Settings";
import AccountSettings from "./components/settingsSection/accountSettings/AccountSettings";
import ReportSettings from "./components/settingsSection/reportSettings/ReportSettings";
import Messages from "./components/Pages/Messages";
import FriendsSidebar from "./components/messagesSection/chatSidebar/friendsSidebar/FriendsSidebar";
import ConversationSidebar from "./components/messagesSection/chatSidebar/conversationSidebar/ConversationSidebar";
import FriendInvitations from "./components/userPanelSection/userProfileContent/friendInvitations/FriendInvitations";
import UserNotFound from "./components/Pages/UserNotFound";
import useAuth from "./hooks/useAuth";

const ProfileRedirect = () => {
  const { user } = useAuth();
  if (!user?.id) {
    return <Navigate to="/" replace />;
  }
  return <Navigate to={`userInfo/${user.id}`} replace />;
};

function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="profile" element={<Profile />}>
        <Route index element={<ProfileRedirect />} />
        <Route path="userInfo" element={<ProfileRedirect />} />
        <Route path="userInfo/:id" element={<UserInfo />} />
        <Route path="foreignInvitations" element={<ForeignInvitations />} />
        <Route path="offerStatuses" element={<OfferStatuses />} />
        <Route path="joinedOffers" element={<JoinedOffers />} />
        <Route path="friendInvitations" element={<FriendInvitations />} />
      </Route>
      <Route path="user-not-found" element={<UserNotFound />} />
      <Route path="/offer/:id" element={<Offer />} />
      <Route path="settings" element={<Settings />}>
        <Route index element={<AccountSettings />} />
        <Route path="account" element={<AccountSettings />} />
        <Route path="reports" element={<ReportSettings />} />
      </Route>
      <Route path="messages" element={<Messages />}>
        <Route index element={<ConversationSidebar />} />
        <Route path="conversations/:conversationId?" element={<ConversationSidebar />} />
        <Route path="friends" element={<FriendsSidebar />} />
      </Route>
    </Routes>
  );
}

export default App;
