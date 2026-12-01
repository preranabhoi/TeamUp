import { BellOff } from "lucide-react";
import EmptyState from "../EmptyState";
import NotificationItem from "./NotificationItem";

const NotificationList = ({
  notifications,
  onMarkRead,
  onAfterNavigate,
  compact = false,
}) => {
  if (!notifications || notifications.length === 0) {
    if (compact) {
      return (
        <div className="notification-empty-compact">
          No notifications yet.
        </div>
      );
    }
    return (
      <EmptyState
        icon={BellOff}
        title="You're all caught up"
        description="Notifications about join requests, acceptances, project updates, and shared files will appear here."
      />
    );
  }

  return (
    <div className={compact ? "notification-list-compact" : "list-stack"}>
      {notifications.map((item) => (
        <NotificationItem
          key={item._id}
          notification={item}
          onMarkRead={onMarkRead}
          onAfterNavigate={onAfterNavigate}
          compact={compact}
        />
      ))}
    </div>
  );
};

export default NotificationList;
