import api from "./api";

export const chatService = {
  async getProjectMessages(projectId, page = 1, limit = 30) {
    const { data } = await api.get(`/projects/${projectId}/messages`, {
      params: { page, limit },
    });
    return data;
  },
};
