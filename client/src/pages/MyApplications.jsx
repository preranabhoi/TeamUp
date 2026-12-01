import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Send,
  Calendar,
  User,
  AlertCircle,
  Compass,
  FolderOpen,
} from "lucide-react";
import { requestService } from "../services/requestService";
import { getApiErrorMessage } from "../services/api";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const STATUS_LABELS = {
  Pending: "Waiting for Approval",
  Accepted: "Accepted",
  Rejected: "Application Rejected",
};

const MyApplications = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadRequests = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await requestService.getMyRequests();
        if (active) setRequests(data.requests || []);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Failed to load your applications."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRequests();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">
            Track the status of your collaboration requests and open project
            workspaces once accepted.
          </p>
        </div>

        <Link to="/explore" className="btn btn-primary">
          <Compass size={17} />
          <span>Explore Projects</span>
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading your applications..." />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No applications submitted yet"
          description="Browse open student projects and send a join request to collaborate."
          action={
            <Link to="/explore" className="btn btn-primary">
              <Compass size={16} />
              <span>Find a Project</span>
            </Link>
          }
        />
      ) : (
        <div className="list-stack">
          {requests.map((req) => {
            const proj = req.project || {};
            const creator = proj.creator || {};
            const statusClass = `badge-${req.status.toLowerCase()}`;
            const statusText = STATUS_LABELS[req.status] || req.status;

            return (
              <article key={req._id} className="request-card">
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
                      {proj.category && (
                        <span className="badge badge-category">
                          {proj.category}
                        </span>
                      )}
                      <span className={`badge ${statusClass}`}>
                        {statusText}
                      </span>
                    </div>

                    <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                      {proj._id ? (
                        <Link to={`/projects/${proj._id}`}>{proj.title}</Link>
                      ) : (
                        "Project Unavailable"
                      )}
                    </h3>
                  </div>

                  {proj._id && (
                    <div className="request-actions">
                      {req.status === "Accepted" && (
                        <Link
                          to={`/projects/${proj._id}/workspace`}
                          className="btn btn-primary btn-sm"
                        >
                          <FolderOpen size={15} />
                          <span>Open Workspace</span>
                        </Link>
                      )}
                      <Link
                        to={`/projects/${proj._id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View Project
                      </Link>
                    </div>
                  )}
                </div>

                <div className="request-message-box">
                  <div
                    className="form-hint"
                    style={{ marginBottom: "4px", fontWeight: 600 }}
                  >
                    Your Pitch
                  </div>
                  {req.message}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "18px",
                    fontSize: "0.85rem",
                    color: "var(--text-muted)",
                  }}
                >
                  <span className="meta-item">
                    <User size={14} />
                    Creator: {creator.name || "Unknown"}
                    {creator.email ? ` (${creator.email})` : ""}
                  </span>
                  <span className="meta-item">
                    <Calendar size={14} />
                    Applied{" "}
                    {req.createdAt
                      ? new Date(req.createdAt).toLocaleDateString()
                      : ""}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyApplications;
