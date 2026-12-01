import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, AlertCircle, Plus, X, Users, Github } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";

const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const Register = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    githubUsername: "",
    bio: "",
  });
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;

    const parts = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSkills((prev) => {
      const next = [...prev];
      parts.forEach((part) => {
        if (!next.some((s) => s.toLowerCase() === part.toLowerCase())) {
          next.push(part);
        }
      });
      return next;
    });
    setSkillInput("");
  };

  const removeSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const validate = () => {
    const errors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = "Full name must be at least 2 characters";
    }
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address";
    }
    if (!formData.password || formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    const gh = formData.githubUsername.trim();
    if (gh && !GITHUB_USERNAME_REGEX.test(gh)) {
      errors.githubUsername =
        "GitHub username must be 1–39 letters, numbers, or single hyphens (without @)";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!validate()) return;

    // Include any un-added skill currently typed in the skill input box
    const finalSkills = [...skills];
    if (skillInput.trim()) {
      skillInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((part) => {
          if (
            !finalSkills.some((s) => s.toLowerCase() === part.toLowerCase())
          ) {
            finalSkills.push(part);
          }
        });
    }

    setSubmitting(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        skills: finalSkills,
        bio: formData.bio.trim(),
        githubUsername: formData.githubUsername.trim(),
      });
      showToast("Account created! Welcome to TeamUp.", "success");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setApiError(getApiErrorMessage(error, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: "520px" }}>
        <div className="auth-header">
          <div className="brand-badge" style={{ margin: "0 auto" }}>
            <Users size={18} />
          </div>
          <h1>Create Your Account</h1>
          <p>Join TeamUp to publish ideas and find teammates.</p>
        </div>

        {apiError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              className="form-input"
              placeholder="e.g. Aarav Sharma"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              autoComplete="name"
            />
            {fieldErrors.name && (
              <p className="form-error">{fieldErrors.name}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              placeholder="you@university.edu"
              value={formData.email}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, email: e.target.value }))
              }
              autoComplete="email"
            />
            {fieldErrors.email && (
              <p className="form-error">{fieldErrors.email}</p>
            )}
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="reg-password" className="form-label">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                className="form-input"
                placeholder="Min 6 characters"
                value={formData.password}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, password: e.target.value }))
                }
                autoComplete="new-password"
              />
              {fieldErrors.password && (
                <p className="form-error">{fieldErrors.password}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm" className="form-label">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                className="form-input"
                placeholder="Repeat password"
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                autoComplete="new-password"
              />
              {fieldErrors.confirmPassword && (
                <p className="form-error">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-github" className="form-label">
              <span className="meta-item">
                <Github size={15} /> GitHub Username (Optional)
              </span>
            </label>
            <input
              id="reg-github"
              type="text"
              className="form-input"
              placeholder="e.g. octocat (without @)"
              value={formData.githubUsername}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  githubUsername: e.target.value,
                }))
              }
            />
            {fieldErrors.githubUsername ? (
              <p className="form-error">{fieldErrors.githubUsername}</p>
            ) : (
              <p className="form-hint">
                Used by project creators to invite you to GitHub repositories.
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-skills" className="form-label">
              Skills (Optional)
            </label>
            <div className="skill-input-row">
              <input
                id="reg-skills"
                type="text"
                className="form-input"
                placeholder="e.g. React, Node.js, Figma"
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
            <p className="form-hint">
              Press Enter or click Add (comma-separated skills supported).
            </p>
            {skills.length > 0 && (
              <div className="skills-list" style={{ marginTop: "6px" }}>
                {skills.map((skill) => (
                  <span key={skill} className="skill-chip">
                    {skill}
                    <button
                      type="button"
                      className="skill-chip-remove"
                      onClick={() => removeSkill(skill)}
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-bio" className="form-label">
              Short Bio (Optional)
            </label>
            <textarea
              id="reg-bio"
              className="form-textarea"
              style={{ minHeight: "76px" }}
              placeholder="Tell teammates about your major, interests, or past projects..."
              value={formData.bio}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, bio: e.target.value }))
              }
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: "100%", marginTop: "4px" }}
            disabled={submitting}
          >
            <UserPlus size={18} />
            <span>{submitting ? "Creating account..." : "Create Account"}</span>
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
