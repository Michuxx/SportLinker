import { Link } from "react-router";
import "./userProfileLink.css";

const UserProfileLink = ({ userId, name, children, className = "" }) => {
  const id = Number(userId);
  if (!Number.isSafeInteger(id) || id <= 0) return children;

  return (
    <Link
      to={`/profile/userInfo/${id}`}
      className={`user-profile-link ${className}`.trim()}
      aria-label={name ? `Zobacz profil: ${name}` : "Zobacz profil użytkownika"}
    >
      {children}
    </Link>
  );
};

export default UserProfileLink;
