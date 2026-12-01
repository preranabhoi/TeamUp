import { MessageSquare, Wifi, WifiOff, Loader2 } from "lucide-react";

const STATUS_CONFIG = {
  connected: {
    label: "Connected",
    badgeClass: "badge-open",
    Icon: Wifi,
  },
  connecting: {
    label: "Connecting",
    badgeClass: "badge-pending",
    Icon: Loader2,
  },
  disconnected: {
    label: "Disconnected",
    badgeClass: "badge-closed",
    Icon: WifiOff,
  },
};

const ChatHeader = ({ projectTitle, memberCount, connectionStatus }) => {
  const status = STATUS_CONFIG[connectionStatus] || STATUS_CONFIG.disconnected;
  const StatusIcon = status.Icon;

  return (
    <div className="chat-header">
      <div className="chat-header-title">
        <span className="stat-icon stat-icon-indigo" style={{ width: "36px", height: "36px" }}>
          <MessageSquare size={18} />
        </span>
        <div>
          <h3 style={{ margin: 0, fontSize: "1.02rem" }}>
            {projectTitle} – Team Chat
          </h3>
          <span className="form-hint">
            {memberCount} workspace {memberCount === 1 ? "member" : "members"}
          </span>
        </div>
      </div>

      <span className={`badge ${status.badgeClass}`}>
        <StatusIcon
          size={13}
          className={connectionStatus === "connecting" ? "icon-spin" : ""}
        />
        <span>{status.label}</span>
      </span>
    </div>
  );
};

export default ChatHeader;
