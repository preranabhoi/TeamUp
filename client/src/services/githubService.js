import api from "./api";

export const githubService = {
  async getConnectUrl(redirect = "/profile") {
    const { data } = await api.get("/github/connect", {
      params: { redirect },
    });
    return data;
  },

  async getStatus(verify = false) {
    const { data } = await api.get("/github/status", {
      params: verify ? { verify: "true" } : undefined,
    });
    return data;
  },

  async disconnect() {
    const { data } = await api.delete("/github/disconnect");
    return data;
  },

  async inviteMember(projectId, memberId, mode = "auto") {
    const { data } = await api.post(`/projects/${projectId}/github/invite`, {
      memberId,
      mode,
    });
    return data;
  },

  async refreshAccessStatus(projectId, memberId) {
    const payload = memberId ? { memberId } : {};
    const { data } = await api.post(
      `/projects/${projectId}/github/refresh`,
      payload
    );
    return data;
  },
};
