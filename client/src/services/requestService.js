import api from "./api";

export const requestService = {
  async createJoinRequest(projectId, message) {
    const { data } = await api.post("/requests", { projectId, message });
    return data;
  },

  async getMyRequests() {
    const { data } = await api.get("/requests/mine");
    return data;
  },

  async getProjectRequests(projectId) {
    const { data } = await api.get(`/requests/project/${projectId}`);
    return data;
  },

  async updateRequestStatus(requestId, status) {
    const { data } = await api.patch(`/requests/${requestId}/status`, {
      status,
    });
    return data;
  },
};
