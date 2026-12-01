import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  LogOut,
  Mail,
  Calendar,
  Github,
  Save,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Unlink,
  Link as LinkIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authService } from "../services/authService";
import { githubService } from "../services/githubService";
import { getApiErrorMessage } from "../services/api";

const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const Profile = () => {
  const { user, logout, updateUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    githubUsername: user?.githubUsername || "",
    bio: user?.bio || "",
    skills: user?.skills || [],
  });
  const [skillInput, setSkillInput] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [githubStatus, setGithubStatus] = useState({
    loading: true,
    configured: false,
    githubConnected: Boolean(user?.githubConnected),
    githubUsername: user?.githubUsername || "",
    githubConnectedAt: user?.githubConnectedAt || null,
  });
  const [githubActionLoading, setGithubActionLoading] = useState(false);

  useEffect(() => {
    setFormData({
      name: user?.name || "",
      githubUsername: user?.githubUsername || "",
      bio: user?.bio || "",
      skills: user?.skills || [],
    });
  }, [user]);

  useEffect(() => {
    const ghParam = searchParams.get("github");
    const reason = searchParams.get("reason");

    if (ghParam === "connected") {
      showToast("GitHub account connected successfully!", "success");
      refreshUser();
      searchParams.delete("github");
      setSearchParams(searchParams, { replace: true });
    } else if (ghParam === "error") {
      showToast(
        `GitHub connection failed${reason ? `: ${reason}` : "."}`,
        "error"
      );
      searchParams.delete("github");
      searchParams.delete("reason");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, showToast, refreshUser]);

  useEffect(() => {
    let active = true;
    const loadGithubStatus = async () => {
      try {
        const data = await githubService.getStatus(true);
        if (active) {
          setGithubStatus({
            loading: false,
            configured: Boolean(data.configured),
            githubConnected: Boolean(data.githubConnected),
            githubUsername: data.githubUsername || "",
            githubConnectedAt: data.githubConnectedAt || null,
          });
        }
      } catch {
        if (active) {
          setGithubStatus((prev) => ({ ...prev, loading: false }));
        }
      }
    };
    loadGithubStatus();
    return () => {
      active = false;
    };
  }, [user?.githubConnected]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    const parts = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setFormData((prev) => {
      const next = [...prev.skills];
      parts.forEach((p) => {
        if (!next.some((s) => s.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      });
      return { ...prev, skills: next };
    });
    setSkillInput("");
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError("");

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setProfileError("Name must be at least 2 characters.");
      return;
    }

    const gh = formData.githubUsername.trim();
    if (gh && !GITHUB_USERNAME_REGEX.test(gh)) {
      setProfileError(
        "GitHub username must be 1–39 letters, numbers, or single hyphens (no @)."
      );
      return;
    }

    setSavingProfile(true);
    try {
      const data = await authService.updateProfile({
        name: formData.name.trim(),
        githubUsername: gh,
        bio: formData.bio.trim(),
        skills: formData.skills,
      });
      updateUser(data.user);
      setEditing(false);
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      setProfileError(getApiErrorMessage(err, "Failed to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConnectGithub = async () => {
    setGithubActionLoading(true);
    try {
      const data = await githubService.getConnectUrl("/profile");
      if (data.authorizeUrl) {
        window.location.href = data.authorizeUrl;
      }
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Unable to start GitHub connection."),
        "error"
      );
      setGithubActionLoading(false);
    }
  };

  const handleDisconnectGithub = async () => {
    setGithubActionLoading(true);
    try {
      const data = await githubService.disconnect();
      updateUser(data.user);
      setGithubStatus((prev) => ({
        ...prev,
        githubConnected: false,
        githubConnectedAt: null,
      }));
      showToast("GitHub account disconnected.", "info");
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Failed to disconnect GitHub account."),
        "error"
      );
    } finally {
      setGithubActionLoading(false);
    }
  };

  const initials =
    user?.name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">
            Manage your student profile, GitHub username, and GitHub account
            connection.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setProfileError("");
            setEditing((v) => !v);
          }}
        >
          {editing ? "Cancel Editing" : "Edit Profile"}
        </button>
      </div>

      <div className="list-stack" style={{ maxWidth: "760px" }}>
        <div className="card">
          <div className="profile-header">
            <div className="profile-avatar-lg">{initials}</div>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: "0 0 4px", fontSize: "1.35rem" }}>
                {user?.name}
              </h2>
              <div
                className="meta-item"
                style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}
              >
                <Mail size={15} />
                <span>{user?.email}</span>
              </div>
            </div>
          </div>

          {editing ? (
            <form onSubmit={handleSaveProfile}>
              {profileError && (
                <div className="alert alert-error">
                  <AlertCircle size={16} />
                  <span>{profileError}</span>
                </div>
              )}

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="prof-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prof-github" className="form-label">
                    GitHub Username
                  </label>
                  <input
                    id="prof-github"
                    type="text"
                    className="form-input"
                    placeholder="e.g. octocat"
                    value={formData.githubUsername}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        githubUsername: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="prof-bio" className="form-label">
                  Bio
                </label>
                <textarea
                  id="prof-bio"
                  className="form-textarea"
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, bio: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="prof-skills" className="form-label">
                  Skills
                </label>
                <div className="skill-input-row">
                  <input
                    id="prof-skills"
                    type="text"
                    className="form-input"
                    placeholder="Add a skill..."
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={addSkill}
                  >
                    <Plus size={16} />
                    <span>Add</span>
                  </button>
                </div>
                {formData.skills.length > 0 && (
                  <div className="skills-list" style={{ marginTop: "8px" }}>
                    {formData.skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                        <button
                          type="button"
                          className="skill-chip-remove"
                          onClick={() =>
                            setFormData((p) => ({
                              ...p,
                              skills: p.skills.filter((s) => s !== skill),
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

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingProfile}
                >
                  <Save size={16} />
                  <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="profile-meta">
                <div>
                  <p className="profile-field-label">GitHub Username</p>
                  <p className="profile-field-value meta-item">
                    <Github size={15} />
                    <span>
                      {user?.githubUsername ? (
                        <a
                          href={`https://github.com/${user.githubUsername}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--primary)", fontWeight: 600 }}
                        >
                          @{user.githubUsername}
                        </a>
                      ) : (
                        "Not set (click Edit Profile to add)"
                      )}
                    </span>
                  </p>
                </div>

                <div>
                  <p className="profile-field-label">Account Created</p>
                  <p className="profile-field-value meta-item">
                    <Calendar size={15} />
                    <span>
                      {user?.createdAt
                        ? new Date(user.createdAt).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            }
                          )
                        : "N/A"}
                    </span>
                  </p>
                </div>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <p className="profile-field-label">Bio</p>
                <p className="profile-field-value">
                  {user?.bio ? user.bio : "No bio added yet."}
                </p>
              </div>

              <div style={{ marginBottom: "24px" }}>
                <p className="profile-field-label">Skills</p>
                {user?.skills?.length > 0 ? (
                  <div className="skills-list">
                    {user.skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="form-hint">No skills listed.</p>
                )}
              </div>
            </>
          )}

          <div
            style={{
              paddingTop: "18px",
              borderTop: "1px solid var(--border)",
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* GitHub Account Connection (OAuth App Integration) */}
        <div className="card">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "10px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1.1rem" }} className="meta-item">
              <Github size={18} />
              <span>GitHub Account Connection</span>
            </h3>

            <span
              className={`badge ${
                githubStatus.githubConnected ? "badge-open" : "badge-neutral"
              }`}
            >
              {githubStatus.githubConnected ? "Connected" : "Not Connected"}
            </span>
          </div>

          <p
            style={{
              margin: "0 0 16px",
              fontSize: "0.92rem",
              color: "var(--text-secondary)",
            }}
          >
            Project creators can connect their GitHub account via TeamUp&apos;s
            GitHub App to automatically invite accepted teammates to project
            repositories. Access tokens are encrypted and stored strictly on the
            backend.
          </p>

          {githubStatus.loading ? (
            <p className="form-hint">Checking GitHub connection status...</p>
          ) : !githubStatus.configured ? (
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>
                GitHub App OAuth credentials are not configured on the backend
                server. You can still link a repository URL on your projects and
                use the manual collaborator invitation workflow inside Project
                Workspaces.
              </span>
            </div>
          ) : githubStatus.githubConnected ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div className="meta-item" style={{ color: "var(--success)" }}>
                <CheckCircle2 size={17} />
                <span>
                  Connected as{" "}
                  <strong>@{githubStatus.githubUsername}</strong>
                </span>
              </div>

              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={handleDisconnectGithub}
                disabled={githubActionLoading}
              >
                <Unlink size={15} />
                <span>
                  {githubActionLoading
                    ? "Disconnecting..."
                    : "Disconnect GitHub"}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConnectGithub}
              disabled={githubActionLoading}
            >
              <LinkIcon size={16} />
              <span>
                {githubActionLoading
                  ? "Redirecting to GitHub..."
                  : "Connect GitHub Account"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
