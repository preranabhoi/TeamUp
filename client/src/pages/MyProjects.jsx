import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderPlus,
  ClipboardList,
  ExternalLink,
  Trash2,
  Users,
  AlertCircle,
  FolderKanban,
  FolderOpen,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { projectService } from "../services/projectService";
import { getApiErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import ConfirmDialog from "../components/ConfirmDialog";

const MyProjects = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMyProjects = useCallback(async () => {
    if (!user?._id) return;
    setLoading(true);
    setError("");
    try {
      const owned = await projectService.getCreatorProjects(user._id);
      setProjects(owned);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load your projects."));
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadMyProjects();
  }, [loadMyProjects]);

  const handleDelete = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      await projectService.deleteProject(projectToDelete._id);
      setProjects((prev) => prev.filter((p) => p._id !== projectToDelete._id));
      showToast("Project deleted successfully.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to delete project."), "error");
    } finally {
      setDeleting(false);
      setProjectToDelete(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Projects</h1>
          <p className="page-subtitle">
            Manage the project ideas you have published, open workspaces, and
            review incoming requests.
          </p>
        </div>

        <Link to="/projects/create" className="btn btn-primary">
          <FolderPlus size={17} />
          <span>New Project</span>
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading your projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="You haven't created any projects yet"
          description="Publish your project idea to start attracting talented teammates."
          action={
            <Link to="/projects/create" className="btn btn-primary">
              <FolderPlus size={16} />
              <span>Create Your First Project</span>
            </Link>
          }
        />
      ) : (
        <div className="list-stack">
          {projects.map((project) => (
            <article key={project._id} className="request-card">
              <div className="request-card-header">
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap",
                      marginBottom: "6px",
                    }}
                  >
                    <span className="badge badge-category">
                      {project.category}
                    </span>
                    <span
                      className={`badge ${
                        project.status === "Open"
                          ? "badge-open"
                          : "badge-closed"
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: "1.12rem" }}>
                    <Link to={`/projects/${project._id}`}>{project.title}</Link>
                  </h3>
                </div>

                <div
                  className="meta-item"
                  style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}
                >
                  <Users size={15} />
                  <span>Capacity: {project.teamSize} members</span>
                </div>
              </div>

              <p
                style={{
                  margin: 0,
                  color: "var(--text-secondary)",
                  fontSize: "0.92rem",
                }}
              >
                {project.description}
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  paddingTop: "10px",
                  borderTop: "1px solid var(--border)",
                }}
              >
                <span className="form-hint">
                  Created{" "}
                  {project.createdAt
                    ? new Date(project.createdAt).toLocaleDateString()
                    : "Recently"}
                </span>

                <div className="request-actions">
                  <Link
                    to={`/projects/${project._id}/workspace`}
                    className="btn btn-primary btn-sm"
                  >
                    <FolderOpen size={15} />
                    <span>Open Workspace</span>
                  </Link>
                  <Link
                    to={`/projects/${project._id}/requests`}
                    className="btn btn-soft btn-sm"
                  >
                    <ClipboardList size={15} />
                    <span>View Applications</span>
                  </Link>
                  <Link
                    to={`/projects/${project._id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={15} />
                    <span>Manage Project</span>
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => setProjectToDelete(project)}
                  >
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(projectToDelete)}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.title}"? Projects that already have accepted teammates cannot be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
};

export default MyProjects;
