import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Github,
  ExternalLink,
  Copy,
  RefreshCw,
  Info,
  LayoutGrid,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  ClipboardList,
  Link as LinkIcon,
  Mail,
  Send,
} from "lucide-react";
import { projectService } from "../services/projectService";
import { githubService } from "../services/githubService";
import { getApiErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

const INVITATION_BADGE_MAP = {
  "Not Invited": "badge-neutral",
  "Invitation Pending": "badge-pending",
  "Already Collaborator": "badge-open",
  "Invitation Accepted": "badge-open",
  "Invitation Failed": "badge-rejected",
  "Manual Action Required": "badge-pending",
};

const ProjectWorkspace = () => {
  const { projectId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [invitingMemberId, setInvitingMemberId] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [connectingGithub, setConnectingGithub] = useState(false);
  const [manualFallbackMember, setManualFallbackMember] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await projectService.getProjectWorkspace(projectId);
      setWorkspace(data.workspace);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "You do not have permission to access this project workspace."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    const gh = searchParams.get("github");
    if (gh === "connected") {
      showToast("GitHub account connected! You can now invite teammates.", "success");
      setActiveTab("github");
      searchParams.delete("github");
      setSearchParams(searchParams, { replace: true });
      loadWorkspace();
    } else if (gh === "error") {
      const reason = searchParams.get("reason");
      showToast(`GitHub connection failed${reason ? `: ${reason}` : "."}`, "error");
      searchParams.delete("github");
      searchParams.delete("reason");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, showToast, loadWorkspace]);

  const handleCopy = async (text, label = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label, "success");
    } catch {
      showToast("Could not copy automatically—please copy manually.", "info");
    }
  };

  const handleConnectGithub = async () => {
    setConnectingGithub(true);
    try {
      const data = await githubService.getConnectUrl(
        `/projects/${projectId}/workspace`
      );
      if (data.authorizeUrl) {
        window.location.href = data.authorizeUrl;
      }
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Unable to initiate GitHub authorization."),
        "error"
      );
      setConnectingGithub(false);
    }
  };

  const handleInviteMember = async (member, mode = "auto") => {
    setInvitingMemberId(member._id);
    try {
      const res = await githubService.inviteMember(projectId, member._id, mode);
      if (res.manualFallback) {
        setManualFallbackMember(member);
      }
      showToast(res.message, res.manualFallback ? "info" : "success");
      await loadWorkspace();
    } catch (err) {
      const msg = getApiErrorMessage(err, "GitHub invitation failed.");
      showToast(msg, "error");
      if (err.response?.data?.code === "GITHUB_NOT_CONNECTED") {
        setManualFallbackMember(member);
      }
      await loadWorkspace();
    } finally {
      setInvitingMemberId("");
    }
  };

  const handleRefreshStatus = async (memberId) => {
    setRefreshing(true);
    try {
      const res = await githubService.refreshAccessStatus(projectId, memberId);
      showToast(res.message, res.refreshed ? "success" : "info");
      await loadWorkspace();
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Failed to refresh GitHub collaborator status."),
        "error"
      );
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading project workspace..." />;
  }

  if (error || !workspace) {
    return (
      <div className="card" style={{ maxWidth: "600px" }}>
        <div className="alert alert-error">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error || "Workspace access denied."}</span>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          Workspaces are private to the project creator and students whose join
          requests have been accepted.
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link to={`/projects/${projectId}`} className="btn btn-secondary">
            <ArrowLeft size={16} />
            <span>Back to Project Details</span>
          </Link>
          <Link to="/explore" className="btn btn-primary">
            Explore Projects
          </Link>
        </div>
      </div>
    );
  }

  const {
    project,
    creator,
    teamMembers,
    githubRepoUrl,
    currentUserRole,
    githubIntegration,
    myInvitation,
  } = workspace;

  const isCreator = currentUserRole === "creator";
  const acceptedMembers = teamMembers.filter((m) => m.role === "member");
  const progressPct = Math.min(
    100,
    Math.round((project.currentTeamSize / project.teamSize) * 100)
  );
  const canAutoInvite = Boolean(
    githubIntegration?.configured && githubIntegration?.creatorConnected
  );

  return (
    <div>
      <div style={{ marginBottom: "14px" }}>
        <Link to={`/projects/${projectId}`} className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Project Details</span>
        </Link>
      </div>

      {/* A. Workspace Header */}
      <div className="card workspace-header-card">
        <div className="request-card-header">
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                marginBottom: "8px",
              }}
            >
              <span className="badge badge-category">{project.category}</span>
              <span
                className={`badge ${
                  project.status === "Open" ? "badge-open" : "badge-closed"
                }`}
              >
                {project.status}
              </span>
              <span className="badge badge-violet">
                {isCreator ? "Creator Workspace" : "Member Workspace"}
              </span>
            </div>

            <h1 className="page-title">{project.title}</h1>
            <p className="page-subtitle" style={{ maxWidth: "780px" }}>
              {project.description}
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "8px",
            }}
          >
            <span className="user-pill">
              <Users size={15} />
              <span>
                {project.currentTeamSize} / {project.teamSize} Members
              </span>
            </span>
            {isCreator && (
              <Link
                to={`/projects/${projectId}/requests`}
                className="btn btn-soft btn-sm"
              >
                <ClipboardList size={15} />
                <span>Manage Requests</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* B. Workspace Navigation Tabs */}
      <div className="workspace-tabs" role="tablist" aria-label="Workspace sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={`workspace-tab ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutGrid size={16} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "members"}
          className={`workspace-tab ${activeTab === "members" ? "active" : ""}`}
          onClick={() => setActiveTab("members")}
        >
          <Users size={16} />
          <span>Team Members ({teamMembers.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "github"}
          className={`workspace-tab ${activeTab === "github" ? "active" : ""}`}
          onClick={() => setActiveTab("github")}
        >
          <Github size={16} />
          <span>GitHub Repository</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "info"}
          className={`workspace-tab ${activeTab === "info" ? "active" : ""}`}
          onClick={() => setActiveTab("info")}
        >
          <Info size={16} />
          <span>Project Information</span>
        </button>
      </div>

      {/* C. Overview Section */}
      {activeTab === "overview" && (
        <div className="details-layout">
          <div className="card">
            <h2 style={{ margin: "0 0 12px", fontSize: "1.18rem" }}>
              Project Overview
            </h2>
            <p className="details-description" style={{ marginTop: 0 }}>
              {project.description}
            </p>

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
              <p className="form-hint">No specific required skills listed.</p>
            )}
          </div>

          <div className="list-stack">
            <div className="card">
              <h3 style={{ margin: "0 0 8px", fontSize: "1rem" }}>
                Team Progress
              </h3>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.88rem",
                  color: "var(--text-secondary)",
                }}
              >
                <span>
                  {project.currentTeamSize} of {project.teamSize} filled
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="form-hint">
                Available positions: <strong>{project.availableSpots}</strong>{" "}
                {project.availableSpots === 1 ? "spot" : "spots"} remaining
              </p>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>
                Project Creator
              </h3>
              <div className="creator-box" style={{ marginBottom: "10px" }}>
                <span className="user-avatar-sm">
                  {creator.name?.[0]?.toUpperCase() || "C"}
                </span>
                <div>
                  <div style={{ fontWeight: 600 }}>{creator.name}</div>
                  <div className="form-hint">{creator.email}</div>
                </div>
              </div>
              {creator.githubUsername && (
                <div className="meta-item" style={{ fontSize: "0.88rem" }}>
                  <Github size={14} />
                  <span>GitHub: @{creator.githubUsername}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* D. Team Members Section */}
      {activeTab === "members" && (
        <div className="members-grid">
          {teamMembers.map((member) => (
            <article key={member._id} className="member-card">
              <div className="request-card-header">
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span className="user-avatar-sm">
                    {member.name?.[0]?.toUpperCase() || "M"}
                  </span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                      {member.name}
                    </h3>
                    <div className="form-hint meta-item">
                      <Mail size={12} />
                      <span>{member.email}</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`badge ${
                    member.role === "creator" ? "badge-violet" : "badge-open"
                  }`}
                >
                  {member.role === "creator" ? "Creator" : "Member"}
                </span>
              </div>

              {member.bio && (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.9rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {member.bio}
                </p>
              )}

              <div>
                <div className="form-hint" style={{ marginBottom: "6px" }}>
                  GitHub Username:{" "}
                  {member.githubUsername ? (
                    <a
                      href={`https://github.com/${member.githubUsername}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "var(--primary)", fontWeight: 600 }}
                    >
                      @{member.githubUsername}
                    </a>
                  ) : (
                    <span>Not provided</span>
                  )}
                </div>

                {member.skills?.length > 0 && (
                  <div className="skills-list">
                    {member.skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* E. GitHub Repository & Access Management Section */}
      {activeTab === "github" && (
        <div className="list-stack">
          {/* Repository Card */}
          <div className="card">
            <div className="request-card-header">
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: "1.18rem" }} className="meta-item">
                  <Github size={20} />
                  <span>GitHub Repository</span>
                </h2>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                  Central repository for this project workspace.
                </p>
              </div>

              {project.repoVisibility && (
                <span className="badge badge-neutral">
                  {project.repoVisibility === "private"
                    ? "Private Repository"
                    : "Public Repository"}
                </span>
              )}
            </div>

            {!githubRepoUrl ? (
              <div className="alert alert-info" style={{ marginTop: "16px", marginBottom: 0 }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <span>
                    No GitHub repository URL has been linked to this project yet.
                  </span>
                  {isCreator && (
                    <div style={{ marginTop: "8px" }}>
                      <Link
                        to={`/projects/${projectId}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Add Repository URL via Edit Project
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                style={{
                  marginTop: "16px",
                  padding: "16px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-page)",
                  border: "1px solid var(--border)",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>
                    {project.githubRepoOwner} / {project.githubRepoName}
                  </div>
                  <div
                    className="form-hint"
                    style={{ wordBreak: "break-all", marginTop: "4px" }}
                  >
                    {githubRepoUrl}
                  </div>
                </div>

                <a
                  href={githubRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <span>Open on GitHub</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            )}
          </div>

          {/* Creator View: Manage GitHub Access */}
          {isCreator ? (
            <div className="card">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginBottom: "14px",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 4px", fontSize: "1.1rem" }}>
                    Manage GitHub Access
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.88rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Invite accepted TeamUp members as contributors to your
                    GitHub repository.
                  </p>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {canAutoInvite && githubRepoUrl && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRefreshStatus()}
                      disabled={refreshing}
                    >
                      <RefreshCw size={14} />
                      <span>{refreshing ? "Refreshing..." : "Refresh Status"}</span>
                    </button>
                  )}

                  {githubIntegration?.configured &&
                    !githubIntegration?.creatorConnected && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleConnectGithub}
                        disabled={connectingGithub}
                      >
                        <LinkIcon size={14} />
                        <span>
                          {connectingGithub
                            ? "Connecting..."
                            : "Connect GitHub Account"}
                        </span>
                      </button>
                    )}
                </div>
              </div>

              {/* Creator GitHub Account Status Banner */}
              {githubIntegration?.configured ? (
                githubIntegration?.creatorConnected ? (
                  <div className="alert alert-success">
                    <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span>
                      Connected GitHub Account:{" "}
                      <strong>@{githubIntegration.creatorGithubUsername}</strong>.
                      Automatic collaborator invitations are enabled.
                    </span>
                  </div>
                ) : (
                  <div className="alert alert-info">
                    <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span>
                      Your GitHub account is not connected yet. Connect it to
                      send automatic collaborator invitations, or use the manual
                      invitation fallback below.
                    </span>
                  </div>
                )
              ) : (
                <div className="alert alert-info">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    GitHub App credentials are not configured on the backend
                    server. Use the <strong>Manual Invite</strong> workflow
                    below to copy a teammate&apos;s username and add them in your
                    GitHub repository settings.
                  </span>
                </div>
              )}

              {acceptedMembers.length === 0 ? (
                <p className="form-hint" style={{ marginTop: "12px" }}>
                  No accepted TeamUp members yet. Once you accept a student&apos;s
                  join request, they will appear here for GitHub access.
                </p>
              ) : (
                <div className="table-scroll">
                  <table className="workspace-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>GitHub Username</th>
                        <th>TeamUp Status</th>
                        <th>GitHub Invitation Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {acceptedMembers.map((member) => {
                        const inv = member.invitation || {};
                        const invStatus = inv.invitationStatus || "Not Invited";
                        const badgeClass =
                          INVITATION_BADGE_MAP[invStatus] || "badge-neutral";
                        const isBusy = invitingMemberId === member._id;

                        const isCompleted = [
                          "Invitation Pending",
                          "Already Collaborator",
                          "Invitation Accepted",
                        ].includes(invStatus);

                        return (
                          <tr key={member._id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{member.name}</div>
                              <div className="form-hint">{member.email}</div>
                            </td>
                            <td>
                              {member.githubUsername ? (
                                <span style={{ fontWeight: 600 }}>
                                  @{member.githubUsername}
                                </span>
                              ) : (
                                <span className="form-hint">Not provided</span>
                              )}
                            </td>
                            <td>
                              <span className="badge badge-accepted">
                                Accepted
                              </span>
                            </td>
                            <td>
                              <span className={`badge ${badgeClass}`}>
                                {invStatus}
                              </span>
                              {inv.lastError && (
                                <div
                                  className="form-error"
                                  style={{ marginTop: "4px", maxWidth: "240px" }}
                                >
                                  {inv.lastError}
                                </div>
                              )}
                            </td>
                            <td>
                              {!githubRepoUrl ? (
                                <span className="form-hint">
                                  Link repo URL first
                                </span>
                              ) : !member.githubUsername ? (
                                <span className="form-hint">
                                  Needs GitHub username
                                </span>
                              ) : isCompleted ? (
                                <span className="form-hint">
                                  {invStatus === "Invitation Pending"
                                    ? "Awaiting student acceptance on GitHub"
                                    : "Access active"}
                                </span>
                              ) : canAutoInvite ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInviteMember(member, "auto")
                                  }
                                >
                                  <Send size={13} />
                                  <span>
                                    {isBusy
                                      ? "Sending..."
                                      : invStatus === "Invitation Failed"
                                      ? "Retry Invitation"
                                      : "Invite to GitHub"}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInviteMember(member, "manual")
                                  }
                                >
                                  <Github size={13} />
                                  <span>
                                    {isBusy
                                      ? "Recording..."
                                      : invStatus === "Manual Action Required"
                                      ? "View Manual Steps"
                                      : "Manual Invite"}
                                  </span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Manual Invitation Fallback Instructions */}
              {githubRepoUrl &&
                (manualFallbackMember ||
                  acceptedMembers.some(
                    (m) =>
                      m.invitation?.invitationStatus ===
                      "Manual Action Required"
                  )) && (
                  <div className="manual-fallback-box">
                    <h4>Manual GitHub Collaborator Instructions</h4>
                    <p style={{ margin: 0, fontSize: "0.88rem" }}>
                      Because automatic GitHub App invitations are not active,
                      invite the student manually on GitHub (this does{" "}
                      <strong>not</strong> send an automatic invite):
                    </p>
                    <ol>
                      <li>
                        Copy the student&apos;s GitHub username below.
                      </li>
                      <li>
                        Open your repository on GitHub and go to{" "}
                        <strong>Settings → Collaborators</strong>.
                      </li>
                      <li>
                        Click <strong>Add people</strong> and paste the username
                        to send a GitHub invitation.
                      </li>
                    </ol>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "10px",
                        alignItems: "center",
                      }}
                    >
                      {(manualFallbackMember
                        ? [manualFallbackMember]
                        : acceptedMembers.filter(
                            (m) =>
                              m.invitation?.invitationStatus ===
                              "Manual Action Required"
                          )
                      ).map(
                        (m) =>
                          m.githubUsername && (
                            <button
                              key={m._id}
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                handleCopy(
                                  m.githubUsername,
                                  `Copied @${m.githubUsername}`
                                )
                              }
                            >
                              <Copy size={14} />
                              <span>Copy Username (@{m.githubUsername})</span>
                            </button>
                          )
                      )}

                      <a
                        href={`${githubRepoUrl}/settings/access`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        <span>Open GitHub Repository</span>
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                )}
            </div>
          ) : (
            /* Accepted Member View: GitHub Access Status */
            <div className="card">
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginBottom: "12px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                  Your GitHub Collaboration Status
                </h3>

                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span
                    className={`badge ${
                      INVITATION_BADGE_MAP[
                        myInvitation?.invitationStatus || "Not Invited"
                      ] || "badge-neutral"
                    }`}
                  >
                    {myInvitation?.invitationStatus || "Not Invited"}
                  </span>

                  {canAutoInvite && githubRepoUrl && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRefreshStatus()}
                      disabled={refreshing}
                    >
                      <RefreshCw size={14} />
                      <span>{refreshing ? "Checking..." : "Refresh"}</span>
                    </button>
                  )}
                </div>
              </div>

              {myInvitation?.invitationStatus === "Invitation Pending" ? (
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  <Clock size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    GitHub invitation pending for{" "}
                    <strong>@{myInvitation.githubUsername}</strong>. You must
                    accept the invitation on GitHub (via your GitHub
                    notifications or email) before you can access a private
                    repository.
                  </span>
                </div>
              ) : myInvitation?.invitationStatus === "Manual Action Required" ? (
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  <Clock size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    Manual access confirmation pending. The project creator is
                    adding <strong>@{myInvitation.githubUsername}</strong>{" "}
                    directly on GitHub—check your GitHub notifications to accept
                    the repository invite.
                  </span>
                </div>
              ) : myInvitation?.invitationStatus === "Invitation Accepted" ||
                myInvitation?.invitationStatus === "Already Collaborator" ? (
                <div className="alert alert-success" style={{ marginBottom: 0 }}>
                  <CheckCircle2
                    size={18}
                    style={{ flexShrink: 0, marginTop: "2px" }}
                  />
                  <span>
                    Your GitHub collaborator access is confirmed! You can open
                    the repository directly above.
                  </span>
                </div>
              ) : (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.92rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  The project creator has not invited your GitHub account yet.
                  Make sure your GitHub username is saved in{" "}
                  <Link
                    to="/profile"
                    style={{ color: "var(--primary)", fontWeight: 600 }}
                  >
                    your profile
                  </Link>
                  .
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* F. Project Information Section */}
      {activeTab === "info" && (
        <div className="card">
          <h2 style={{ margin: "0 0 18px", fontSize: "1.18rem" }}>
            Project Information
          </h2>

          <div className="info-grid">
            <div>
              <p className="profile-field-label">Category</p>
              <p className="profile-field-value">{project.category}</p>
            </div>
            <div>
              <p className="profile-field-label">Status</p>
              <p className="profile-field-value">{project.status}</p>
            </div>
            <div>
              <p className="profile-field-label">Team Capacity</p>
              <p className="profile-field-value">
                {project.currentTeamSize} / {project.teamSize} members (
                {project.availableSpots} open spots)
              </p>
            </div>
            <div>
              <p className="profile-field-label">Your Workspace Role</p>
              <p className="profile-field-value">
                {isCreator ? "Project Creator" : "Accepted Team Member"}
              </p>
            </div>
            <div>
              <p className="profile-field-label">Created On</p>
              <p className="profile-field-value">
                {project.createdAt
                  ? new Date(project.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "N/A"}
              </p>
            </div>
            <div>
              <p className="profile-field-label">GitHub Repository</p>
              <p className="profile-field-value">
                {githubRepoUrl ? (
                  <a
                    href={githubRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--primary)", fontWeight: 600 }}
                  >
                    {project.githubRepoOwner}/{project.githubRepoName}
                  </a>
                ) : (
                  "Not linked yet"
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectWorkspace;
