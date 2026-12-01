const ChatMessage = ({ message, isOwn }) => {
  const senderName = message.sender?.name || "Teammate";
  const timestamp = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const dateLabel = message.createdAt
    ? new Date(message.createdAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <div className={`chat-message-row ${isOwn ? "own" : "other"}`}>
      <div className={`chat-bubble ${isOwn ? "own" : "other"}`}>
        <div className="chat-bubble-meta">
          <span className="chat-sender-name">
            {isOwn ? "You" : senderName}
          </span>
          <span className="chat-timestamp">
            {dateLabel} {timestamp}
          </span>
        </div>
        <div className="chat-bubble-text">{message.message}</div>
      </div>
    </div>
  );
};

export default ChatMessage;
