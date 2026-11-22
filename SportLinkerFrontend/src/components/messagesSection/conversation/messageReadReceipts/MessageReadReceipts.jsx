import { parseApiDate } from "../../../../utils/dateTime.js";
import Avatar from "../../../component-items/avatar/Avatar";
import "./messageReadReceipts.css";

const readDateFormat = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit", month: "2-digit", year: "numeric",
});
const readTimeFormat = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit", minute: "2-digit",
});

const receiptLabel = (name, lastReadAt) => {
  const date = lastReadAt ? parseApiDate(lastReadAt) : null;
  if (!date || Number.isNaN(date.getTime())) return name;
  return `${name} przeczytał o ${readTimeFormat.format(date)}, ${readDateFormat.format(date)}`;
};

const MessageReadReceipts = ({ readers = [], images = {}, names = {} }) => {
  if (!readers.length) return null;
  const name = (reader) => reader.userName || reader.name || names[reader.userId] || `Użytkownik #${reader.userId}`;
  const description = `Przeczytane przez: ${readers.map(name).join(", ")}`;
  const tooltip = (reader) => receiptLabel(name(reader), reader.lastReadAt);
  return (
    <div className="message-read-receipts" role="group" aria-label={description} title={description}>
      {readers.slice(0, 5).map((reader) => (
        <div className="message-reader-avatar" key={reader.userId} title={tooltip(reader)}>
          <Avatar size={1.25} image={reader.profileImage || reader.imageUrl || images[reader.userId]} />
        </div>
      ))}
      {readers.length > 5 && <span className="message-read-more" title={readers.slice(5).map(tooltip).join("\n")}>+{readers.length - 5}</span>}
    </div>
  );
};

export default MessageReadReceipts;
