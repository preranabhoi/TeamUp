import { useNavigate } from "react-router-dom";
import { LogOut, Mail, Calendar } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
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
            Your student profile details visible to project creators and
            teammates.
          </p>
        </div>
      </div>

      <div className="card profile-card">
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

        <div className="profile-meta">
          <div>
            <p className="profile-field-label">Account Created</p>
            <p className="profile-field-value meta-item">
              <Calendar size={15} />
              <span>
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "N/A"}
              </span>
            </p>
          </div>

          <div>
            <p className="profile-field-label">Role</p>
            <p className="profile-field-value">Student Collaborator</p>
          </div>
        </div>

        <div style={{ marginBottom: "20px" }}>
          <p className="profile-field-label">Bio</p>
          <p className="profile-field-value">
            {user?.bio ? user.bio : "No bio added during registration."}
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
    </div>
  );
};

export default Profile;
