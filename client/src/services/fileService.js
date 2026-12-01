import api from "./api";

export const fileService = {
  async getProjectFiles(projectId) {
    const { data } = await api.get(`/projects/${projectId}/files`);
    return data;
  },

  async uploadProjectFile(projectId, file, onUploadProgress) {
    const formData = new FormData();
    formData.append("file", file);

    const { data } = await api.post(`/projects/${projectId}/files`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (progressEvent) => {
        if (!onUploadProgress || !progressEvent.total) return;
        const pct = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onUploadProgress(pct);
      },
    });
    return data;
  },

  async downloadProjectFile(projectId, fileId, originalName) {
    const response = await api.get(
      `/projects/${projectId}/files/${fileId}/download`,
      { responseType: "blob" }
    );

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", originalName || "download");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },

  async deleteProjectFile(projectId, fileId) {
    const { data } = await api.delete(`/projects/${projectId}/files/${fileId}`);
    return data;
  },
};
