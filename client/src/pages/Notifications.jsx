import { useCallback, useEffect, useState } from "react";
import { CheckCheck, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { notificationService } from "../services/notificationService";
import { useNotifications } from "../context/NotificationContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import NotificationList from "../components/notifications/NotificationList";

const Notifications = () => {
  const { markAsRead, markAllAsRead, unreadCount } = useNotifications();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async (pageNum = 1) => {
    setLoading(true);
    setError("");
    try {
      const data = await notificationService.getNotifications(pageNum, 15);
      setItems(data.notifications || []);
      setPagination(
        data.pagination || { total: 0, page: pageNum, totalPages: 1 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(page);
  }, [loadNotifications, page]);

  const handleMarkOne = async (id) => {
    await markAsRead(id);
    setItems((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast("All notifications marked as read.", "success");
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Failed to mark all as read."),
        "error"
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            Stay updated on applications, workspace activity, and shared files.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleMarkAll}
          >
            <CheckCheck size={16} />
            <span>Mark All as Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading notifications..." />
      ) : (
        <>
          <NotificationList
            notifications={items}
            onMarkRead={handleMarkOne}
          />

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              <span className="pagination-info">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Notifications;
