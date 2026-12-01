import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  X,
  Mail,
  Users,
  AlertCircle,
  ClipboardList,
} from "lucide-react";
import { projectService } from "../services/projectService";
import { requestService } from "../services/requestService";
import { getApiErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import ConfirmDialog from "../components/ConfirmDialog";

const ManageRequests = () => {
  const { projectId } = useParams();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [pendingAction, setPendingAction] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projData, reqData] = await Promise.all([
        projectService.getProjectById(projectId),
        requestService.getProjectRequests(projectId),
      ]);
      setProject(projData.project);
      setRequests(reqData.requests || []);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load applications for this project.")
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { request, status } = pendingAction;

    setProcessing(true);
    try {
      const res = await requestService.updateRequestStatus(request._id, status);

      setRequests((prev) =>
        prev.map((item) =>
          item._id === request._id ? { ...item, status: res.request.status } : item
        )
      );

      // Refresh project team size and Open/Closed status from backend
      const updatedProj = await projectService.getProjectById(projectId);
      setProject(updatedProj.project);

      const emailNote =
        res.emailStatus === "Email Sent"
          ? "Email notification delivered."
          : res.emailStatus === "Email Failed"
          ? "In-app notification sent, but email delivery failed."
          : "In-app notification sent (SMTP not configured for email).";

      if (status === "Accepted") {
        showToast(`Application accepted! ${emailNote}`, "success");
      } else {
        showToast(`Application rejected. ${emailNote}`, "info");
      }
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Failed to update application status."),
        "error"
      );
    } finally {
      setProcessing(false);
      setPendingAction(null);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading project applications..." />;
  }

  if (error) {
    return (
      <div>
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
        <Link to="/my-projects" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to My Projects</span>
        </Link>
      </div>
    );
  }

  const currentTeamSize = project?.currentTeamSize ?? 1;
  const acceptedList = requests.filter((r) => r.status === "Accepted");

  return (
    <div>
      <div style={{ marginBottom: "14px" }}>
        <Link to={`/projects/${projectId}`} className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Project</span>
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Requests</h1>
          <p className="page-subtitle">
            Review applications for <strong>{project?.title}</strong>
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            className={`badge ${
              project?.status === "Open" ? "badge-open" : "badge-closed"
            }`}
          >
            {project?.status}
          </span>
          <span className="user-pill">
            <Users size={15} />
            <span>
              {currentTeamSize} / {project?.teamSize} Team Members
            </span>
          </span>
        </div>
      </div>

      {/* Accepted Team Members Summary */}
      {acceptedList.length > 0 && (
        <div className="card" style={{ marginBottom: "22px" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>
            Accepted Teammates ({acceptedList.length})
          </h3>
          <div className="skills-list">
            {acceptedList.map((item) => (
              <span key={item._id} className="badge badge-accepted">
                {item.applicant?.name} ({item.applicant?.email})
              </span>
            ))}
          </div>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applications received yet"
          description="When students request to join this project, their applications will appear here."
        />
      ) : (
        <div className="list-stack">
          {requests.map((req) => {
            const isPending = req.status === "Pending";
            const applicant = req.applicant || {};

            return (
              <article key={req._id} className="request-card">
                <div className="request-card-header">
                  <div>
                    <h3 style={{ margin: "0 0 4px", fontSize: "1.08rem" }}>
                      {applicant.name || "Applicant"}
                    </h3>
                    {applicant.email && (
                      <div
                        className="form-hint"
                        style={{ display: "flex", alignItems: "center", gap: "5px" }}
                      >
                        <Mail size={13} />
                        <span>{applicant.email}</span>
                      </div>
                    )}
                  </div>

                  <span
                    className={`badge badge-${req.status.toLowerCase()}`}
                  >
                    {req.status}
                  </span>
                </div>

                {applicant.bio && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.9rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {applicant.bio}
                  </p>
                )}

                {applicant.skills?.length > 0 && (
                  <div className="skills-list">
                    {applicant.skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                <div className="request-message-box">
                  <div
                    className="form-hint"
                    style={{ marginBottom: "4px", fontWeight: 600 }}
                  >
                    Application Message
                  </div>
                  {req.message}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <span className="form-hint">
                    Submitted{" "}
                    {req.createdAt
                      ? new Date(req.createdAt).toLocaleDateString()
                      : ""}
                  </span>

                  {isPending && (
                    <div className="request-actions">
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() =>
                          setPendingAction({ request: req, status: "Rejected" })
                        }
                      >
                        <X size={15} />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() =>
                          setPendingAction({ request: req, status: "Accepted" })
                        }
                      >
                        <Check size={15} />
                        <span>Accept</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={
          pendingAction?.status === "Accepted"
            ? "Accept Application"
            : "Reject Application"
        }
        message={
          pendingAction?.status === "Accepted"
            ? `Accept ${pendingAction?.request?.applicant?.name} onto "${project?.title}"? If the team reaches capacity (${project?.teamSize}), the project will automatically close.`
            : `Reject ${pendingAction?.request?.applicant?.name}'s request to join "${project?.title}"?`
        }
        confirmLabel={
          pendingAction?.status === "Accepted" ? "Accept Teammate" : "Reject"
        }
        variant={pendingAction?.status === "Accepted" ? "success" : "danger"}
        loading={processing}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};

export default ManageRequests;
