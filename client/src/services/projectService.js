import api from "./api";

export const PROJECT_CATEGORIES = [
  "Technology",
  "Business",
  "Design",
  "Research",
  "Social Impact",
  "Other",
];

export const projectService = {
  async getProjects(params = {}) {
    const cleanParams = {};
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.category) cleanParams.category = params.category;
    if (params.status) cleanParams.status = params.status;
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;

    const { data } = await api.get("/projects", { params: cleanParams });
    return data;
  },

  async getCreatorProjects(creatorId) {
    const allProjects = [];
    let page = 1;
    let totalPages = 1;

    do {
      const data = await this.getProjects({ page, limit: 50 });
      allProjects.push(...(data.projects || []));
      totalPages = data.pagination?.totalPages || 1;
      page += 1;
    } while (page <= totalPages);

    return allProjects.filter(
      (project) => (project.creator?._id || project.creator) === creatorId
    );
  },

  async getProjectById(id) {
    const { data } = await api.get(`/projects/${id}`);
    return data;
  },

  async getProjectWorkspace(projectId) {
    const { data } = await api.get(`/projects/${projectId}/workspace`);
    return data;
  },

  async createProject(payload) {
    const { data } = await api.post("/projects", payload);
    return data;
  },

  async updateProject(id, payload) {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data;
  },

  async deleteProject(id) {
    const { data } = await api.delete(`/projects/${id}`);
    return data;
  },
};
