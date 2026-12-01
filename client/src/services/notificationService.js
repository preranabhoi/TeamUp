import api from "./api";

export const notificationService = {
  async getNotifications(page = 1, limit = 15, unreadOnly = false) {
    const { data } = await api.get("/notifications", {
      params: { page, limit, unreadOnly },
    });
    return data;
  },

  async getUnreadCount() {
    const { data } = await api.get("/notifications/unread-count");
    return data;
  },

  async markAsRead(notificationId) {
    const { data } = await api.patch(`/notifications/${notificationId}/read`);
    return data;
  },

  async markAllAsRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data;
  },
};
