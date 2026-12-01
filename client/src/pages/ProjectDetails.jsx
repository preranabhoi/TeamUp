import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Calendar,
  Mail,
  Send,
  Edit3,
  Trash2,
  ClipboardList,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Clock,
  XCircle,
  Github,
  X,
  Plus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PROJECT_CATEGORIES, projectService } from "../services/projectService";
import { requestService } from "../services/requestService";
import { getApiErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import ConfirmDialog from "../components/ConfirmDialog";

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [workspaceGithubUrl, setWorkspaceGithubUrl] = useState("");
  const [myApplication, setMyApplication] = useState(null);
  const [acceptedMembers, setAcceptedMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Join Request Modal State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [applyError, setApplyError] = useState("");
  const [applying, setApplying] = useState(false);

  // Edit Project Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState({
    title: "",
    description: "",
    category: "Technology",
    teamSize: 2,
    status: "Open",
    requiredSkills: [],
    githubRepoUrl: "",
  });
  const [editSkillInput, setEditSkillInput] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Confirmation State
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadProjectDetails = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await projectService.getProjectById(id);
      const proj = data.project;
      setProject(proj);

      const creatorId = proj.creator?._id || proj.creator;
      const isOwner = Boolean(user?._id && creatorId === user._id);

      if (isAuthenticated && !isOwner) {
        try {
          const myReqs = await requestService.getMyRequests();
          const match = (myReqs.requests || []).find(
            (r) => (r.project?._id || r.project) === proj._id
          );
          setMyApplication(match || null);
        } catch {
          // Non-fatal
        }
      } else if (isAuthenticated && isOwner) {
        try {
          const [projReqs, wsData] = await Promise.all([
            requestService.getProjectRequests(proj._id),
            projectService.getProjectWorkspace(proj._id),
          ]);
          setAcceptedMembers(
            (projReqs.requests || []).filter((r) => r.status === "Accepted")
          );
          setWorkspaceGithubUrl(wsData.workspace?.githubRepoUrl || "");
        } catch {
          // Non-fatal
        }
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load project details."));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, user?._id]);

  useEffect(() => {
    loadProjectDetails();
  }, [loadProjectDetails]);

  const isCreator = Boolean(
    user?._id && (project?.creator?._id || project?.creator) === user._id
  );

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplyError("");

    if (!applyMessage.trim() || applyMessage.trim().length < 5) {
      setApplyError("Please enter a message of at least 5 characters.");
      return;
    }

    setApplying(true);
    try {
      const res = await requestService.createJoinRequest(
        project._id,
        applyMessage.trim()
      );
      setMyApplication(res.request);
      setShowApplyModal(false);
      setApplyMessage("");
      const emailNote =
        res.emailStatus === "Email Sent"
          ? "Creator notified via email and in-app notification."
          : res.emailStatus === "Email Failed"
          ? "Creator notified in-app (email delivery failed)."
          : "Creator notified in-app (SMTP not configured).";
      showToast(`Application submitted! ${emailNote}`, "success");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to submit join request.");
      setApplyError(msg);
      showToast(msg, "error");
    } finally {
      setApplying(false);
    }
  };

  const openEditModal = () => {
    setEditData({
      title: project.title,
      description: project.description,
      category: project.category,
      teamSize: project.teamSize,
      status: project.status,
      requiredSkills: project.requiredSkills || [],
      githubRepoUrl: workspaceGithubUrl || "",
    });
    setEditSkillInput("");
    setEditError("");
    setShowEditModal(true);
  };

  const addEditSkill = () => {
    const trimmed = editSkillInput.trim();
    if (!trimmed) return;
    const parts = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setEditData((prev) => {
      const next = [...prev.requiredSkills];
      parts.forEach((p) => {
        if (!next.some((s) => s.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      });
      return { ...prev, requiredSkills: next };
    });
    setEditSkillInput("");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError("");

    if (!editData.title.trim() || editData.title.trim().length < 3) {
      setEditError("Title must be at least 3 characters.");
      return;
    }
    if (
      !editData.description.trim() ||
      editData.description.trim().length < 10
    ) {
      setEditError("Description must be at least 10 characters.");
      return;
    }

    setSavingEdit(true);
    try {
      await projectService.updateProject(project._id, {
        title: editData.title.trim(),
        description: editData.description.trim(),
        category: editData.category,
        teamSize: Number(editData.teamSize),
        status: editData.status,
        requiredSkills: editData.requiredSkills,
        githubRepoUrl: editData.githubRepoUrl.trim(),
      });
      setShowEditModal(false);
      showToast("Project updated successfully!", "success");
      await loadProjectDetails();
    } catch (err) {
      setEditError(getApiErrorMessage(err, "Failed to update project."));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await projectService.deleteProject(project._id);
      showToast("Project deleted successfully.", "success");
      navigate("/my-projects", { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, "Could not delete project.");
      showToast(msg, "error");
      setShowDeleteDialog(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className={!isAuthenticated ? "main-content" : ""}>
        <LoadingSpinner message="Loading project details..." />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className={!isAuthenticated ? "main-content" : ""}>
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error || "Project not found."}</span>
        </div>
        <Link to="/explore" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to Explore Projects</span>
        </Link>
      </div>
    );
  }

  const isOpen = project.status === "Open";
  const currentTeamSize = project.currentTeamSize ?? 1;
  const availableSpots =
    project.availableSpots ?? Math.max(0, project.teamSize - currentTeamSize);

  return (
    <div className={!isAuthenticated ? "main-content" : ""}>
      <div style={{ marginBottom: "18px" }}>
        <Link to="/explore" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Projects</span>
        </Link>
      </div>

      <div className="details-layout">
        {/* Main Project Overview */}
        <div className="card">
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <span className="badge badge-category">{project.category}</span>
            <span
              className={`badge ${isOpen ? "badge-open" : "badge-closed"}`}
            >
              {project.status}
            </span>
          </div>

          <h1 className="details-title">{project.title}</h1>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "18px",
              color: "var(--text-muted)",
              fontSize: "0.88rem",
            }}
          >
            <span className="meta-item">
              <Users size={15} />
              Team Capacity: {currentTeamSize} / {project.teamSize} members (
              {availableSpots} {availableSpots === 1 ? "spot" : "spots"} left)
            </span>
            {project.createdAt && (
              <span className="meta-item">
                <Calendar size={15} />
                Posted {new Date(project.createdAt).toLocaleDateString()}
              </span>
            )}
          </div>

          <p className="details-description">{project.description}</p>

          <div>
            <h3 style={{ margin: "0 0 10px", fontSize: "1rem" }}>
              Required Skills
            </h3>
            {project.requiredSkills?.length > 0 ? (
              <div className="skills-list">
                {project.requiredSkills.map((skill) => (
                  <span key={skill} className="skill-chip">
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="form-hint">No specific skills listed.</p>
            )}
          </div>

          {/* Accepted Team Members (visible to creator) */}
          {isCreator && (
            <div
              style={{
                marginTop: "28px",
                paddingTop: "20px",
                borderTop: "1px solid var(--border)",
              }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>
                Accepted Team Members ({acceptedMembers.length})
              </h3>
              {acceptedMembers.length === 0 ? (
                <p className="form-hint">
                  No accepted teammates yet. Review pending requests to build
                  your team.
                </p>
              ) : (
                <div className="list-stack">
                  {acceptedMembers.map((member) => (
                    <div
                      key={member._id}
                      className="creator-box"
                      style={{ marginBottom: 0 }}
                    >
                      <span className="user-avatar-sm">
                        {member.applicant?.name?.[0]?.toUpperCase() || "M"}
                      </span>
                      <div style={{ flex: 1 }}>
                        <strong>{member.applicant?.name}</strong>
                        <div className="form-hint">
                          {member.applicant?.email}
                        </div>
                      </div>
                      <span className="badge badge-accepted">Accepted</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Creator & Actions */}
        <div className="list-stack">
          <div className="card">
            <h3 style={{ margin: "0 0 14px", fontSize: "1rem" }}>
              Project Creator
            </h3>
            <div className="creator-box">
              <span className="user-avatar-sm">
                {project.creator?.name?.[0]?.toUpperCase() || "C"}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>
                  {project.creator?.name || "Student Creator"}
                </div>
                {project.creator?.email && (
                  <div
                    className="form-hint"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      wordBreak: "break-all",
                    }}
                  >
                    <Mail size={12} />
                    <span>{project.creator.email}</span>
                  </div>
                )}
              </div>
            </div>

            {project.creator?.bio && (
              <p
                style={{
                  margin: "0 0 12px",
                  fontSize: "0.88rem",
                  color: "var(--text-secondary)",
                }}
              >
                {project.creator.bio}
              </p>
            )}

            {project.creator?.skills?.length > 0 && (
              <div className="skills-list">
                {project.creator.skills.map((skill) => (
                  <span key={skill} className="skill-chip">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>Actions</h3>

            {isCreator ? (
              <div className="list-stack">
                <Link
                  to={`/projects/${project._id}/workspace`}
                  className="btn btn-primary"
                >
                  <FolderOpen size={17} />
                  <span>Open Workspace</span>
                </Link>
                <Link
                  to={`/projects/${project._id}/requests`}
                  className="btn btn-soft"
                >
                  <ClipboardList size={17} />
                  <span>Manage Requests</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={openEditModal}
                >
                  <Edit3 size={16} />
                  <span>Edit Project</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 size={16} />
                  <span>Delete Project</span>
                </button>
              </div>
            ) : !isAuthenticated ? (
              <div>
                <p
                  style={{
                    margin: "0 0 14px",
                    fontSize: "0.9rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Log in or register as a student to request to join this
                  project.
                </p>
                <Link
                  to="/login"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                >
                  Log In to Apply
                </Link>
              </div>
            ) : myApplication?.status === "Accepted" ? (
              <div className="list-stack">
                <div className="alert alert-success" style={{ marginBottom: 0 }}>
                  <CheckCircle2
                    size={18}
                    style={{ flexShrink: 0, marginTop: "2px" }}
                  />
                  <span>You are an accepted member of this project team.</span>
                </div>
                <Link
                  to={`/projects/${project._id}/workspace`}
                  className="btn btn-primary"
                >
                  <FolderOpen size={17} />
                  <span>Open Workspace</span>
                </Link>
              </div>
            ) : myApplication?.status === "Pending" ? (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <Clock
                  size={18}
                  style={{ flexShrink: 0, marginTop: "2px" }}
                />
                <div>
                  <strong>Application Pending</strong>
                  <div style={{ marginTop: "4px", fontSize: "0.84rem" }}>
                    Waiting for creator review. Workspace access unlocks once
                    accepted.
                  </div>
                </div>
              </div>
            ) : myApplication?.status === "Rejected" ? (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <XCircle
                  size={18}
                  style={{ flexShrink: 0, marginTop: "2px" }}
                />
                <div>
                  <strong>Application Rejected</strong>
                  <div style={{ marginTop: "4px", fontSize: "0.84rem" }}>
                    Your request to join this project was not accepted.
                  </div>
                </div>
              </div>
            ) : !isOpen || availableSpots <= 0 ? (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>
                  This project is currently closed or at full team capacity.
                </span>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "100%" }}
                onClick={() => {
                  setApplyError("");
                  setShowApplyModal(true);
                }}
              >
                <Send size={16} />
                <span>Request to Join</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Request to Join Modal */}
      {showApplyModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">
                Apply to Join &ldquo;{project.title}&rdquo;
              </h3>
              <button
                type="button"
                className="toast-close"
                onClick={() => setShowApplyModal(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {applyError && (
              <div className="alert alert-error">
                <AlertCircle size={16} />
                <span>{applyError}</span>
              </div>
            )}

            <form onSubmit={handleApplySubmit}>
              <div className="form-group">
                <label htmlFor="apply-message" className="form-label">
                  Application Message
                </label>
                <textarea
                  id="apply-message"
                  className="form-textarea"
                  placeholder="Introduce yourself, mention relevant skills, and share how you would like to contribute..."
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowApplyModal(false)}
                  disabled={applying}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={applying}
                >
                  <Send size={15} />
                  <span>{applying ? "Submitting..." : "Submit Request"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: "560px" }}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button
                type="button"
                className="toast-close"
                onClick={() => setShowEditModal(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="alert alert-error">
                <AlertCircle size={16} />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label htmlFor="edit-title" className="form-label">
                  Project Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  className="form-input"
                  value={editData.title}
                  onChange={(e) =>
                    setEditData((p) => ({ ...p, title: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="edit-desc"
                  className="form-textarea"
                  value={editData.description}
                  onChange={(e) =>
                    setEditData((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="edit-cat" className="form-label">
                    Category
                  </label>
                  <select
                    id="edit-cat"
                    className="form-select"
                    value={editData.category}
                    onChange={(e) =>
                      setEditData((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="edit-status" className="form-label">
                    Status
                  </label>
                  <select
                    id="edit-status"
                    className="form-select"
                    value={editData.status}
                    onChange={(e) =>
                      setEditData((p) => ({ ...p, status: e.target.value }))
                    }
                  >
                    <option value="Open">Open</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="edit-team-size" className="form-label">
                    Maximum Team Size
                  </label>
                  <input
                    id="edit-team-size"
                    type="number"
                    min={2}
                    max={50}
                    className="form-input"
                    value={editData.teamSize}
                    onChange={(e) =>
                      setEditData((p) => ({ ...p, teamSize: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="edit-github-url" className="form-label">
                    <span className="meta-item">
                      <Github size={14} /> GitHub Repository URL
                    </span>
                  </label>
                  <input
                    id="edit-github-url"
                    type="url"
                    className="form-input"
                    placeholder="https://github.com/owner/repo"
                    value={editData.githubRepoUrl}
                    onChange={(e) =>
                      setEditData((p) => ({
                        ...p,
                        githubRepoUrl: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="edit-skills" className="form-label">
                  Required Skills
                </label>
                <div className="skill-input-row">
                  <input
                    id="edit-skills"
                    type="text"
                    className="form-input"
                    placeholder="Add a skill..."
                    value={editSkillInput}
                    onChange={(e) => setEditSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addEditSkill();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={addEditSkill}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {editData.requiredSkills.length > 0 && (
                  <div className="skills-list" style={{ marginTop: "8px" }}>
                    {editData.requiredSkills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                        <button
                          type="button"
                          className="skill-chip-remove"
                          onClick={() =>
                            setEditData((p) => ({
                              ...p,
                              requiredSkills: p.requiredSkills.filter(
                                (s) => s !== skill
                              ),
                            }))
                          }
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={savingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Project"
        message={`Are you sure you want to delete "${project.title}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </div>
  );
};

export default ProjectDetails;
