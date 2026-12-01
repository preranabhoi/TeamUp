import { useNavigate } from "react-router-dom";
import { Check, Bell } from "lucide-react";

const getTargetRoute = (notification) => {
  const projectId = notification.project?._id || notification.project;
  if (!projectId) return "/dashboard";

  switch (notification.type) {
    case "NEW_JOIN_REQUEST":
      return `/projects/${projectId}/requests`;
    case "APPLICATION_ACCEPTED":
    case "NEW_FILE_UPLOADED":
    case "TEAM_MEMBER_ADDED":
    case "PROJECT_UPDATED":
      return `/projects/${projectId}/workspace`;
    case "APPLICATION_REJECTED":
    default:
      return `/projects/${projectId}`;
  }
};

const NotificationItem = ({
  notification,
  onMarkRead,
  onAfterNavigate,
  compact = false,
}) => {
  const navigate = useNavigate();

  const handleClick = async () => {
    if (!notification.isRead && onMarkRead) {
      try {
        await onMarkRead(notification._id);
      } catch {
        // Non-fatal
      }
    }
    navigate(getTargetRoute(notification));
    onAfterNavigate?.();
  };

  const handleMarkOnly = async (e) => {
    e.stopPropagation();
    if (!notification.isRead && onMarkRead) {
      await onMarkRead(notification._id);
    }
  };

  const timeText = notification.createdAt
    ? new Date(notification.createdAt).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      className={`notification-item ${
        notification.isRead ? "read" : "unread"
      } ${compact ? "compact" : ""}`}
    >
      <span className="notification-item-icon">
        <Bell size={15} />
      </span>

      <div className="notification-item-body">
        <div className="notification-item-top">
          <strong>{notification.title}</strong>
          {!notification.isRead && <span className="unread-dot" />}
        </div>
        <p className="notification-item-msg">{notification.message}</p>
        <span className="notification-item-time">{timeText}</span>
      </div>

      {!notification.isRead && (
        <button
          type="button"
          className="notification-mark-btn"
          title="Mark as read"
          aria-label="Mark as read"
          onClick={handleMarkOnly}
        >
          <Check size={14} />
        </button>
      )}
    </div>
  );
};

export default NotificationItem;
