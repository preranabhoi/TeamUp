import { Link } from "react-router-dom";
import { CheckCheck } from "lucide-react";
import NotificationList from "./NotificationList";

const NotificationDropdown = ({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) => {
  return (
    <div className="notification-dropdown" role="dialog" aria-label="Notifications">
      <div className="notification-dropdown-header">
        <strong>Notifications</strong>
        {unreadCount > 0 && (
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={onMarkAllRead}
          >
            <CheckCheck size={14} />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="notification-dropdown-body">
        <NotificationList
          notifications={notifications}
          onMarkRead={onMarkRead}
          onAfterNavigate={onClose}
          compact
        />
      </div>

      <div className="notification-dropdown-footer">
        <Link to="/notifications" onClick={onClose}>
          View all notifications
        </Link>
      </div>
    </div>
  );
};

export default NotificationDropdown;
