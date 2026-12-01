import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FolderPlus,
  Plus,
  X,
  AlertCircle,
  ArrowLeft,
  Github,
} from "lucide-react";
import { PROJECT_CATEGORIES, projectService } from "../services/projectService";
import { getApiErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

const validateGithubRepoUrl = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      return "Repository URL must belong to github.com";
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 2) {
      return "URL must include owner and repo (e.g. https://github.com/owner/repo)";
    }
    return "";
  } catch {
    return "Please enter a valid URL (e.g. https://github.com/owner/repo)";
  }
};

const CreateProject = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Technology",
    teamSize: 3,
    githubRepoUrl: "",
  });
  const [skillInput, setSkillInput] = useState("");
  const [requiredSkills, setRequiredSkills] = useState([]);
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

    setRequiredSkills((prev) => {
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
    setRequiredSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim() || formData.title.trim().length < 3) {
      errors.title = "Project title must be at least 3 characters";
    }
    if (
      !formData.description.trim() ||
      formData.description.trim().length < 10
    ) {
      errors.description = "Description must be at least 10 characters";
    }
    const size = Number(formData.teamSize);
    if (!Number.isInteger(size) || size < 2 || size > 50) {
      errors.teamSize = "Team size must be a whole number between 2 and 50";
    }
    const repoErr = validateGithubRepoUrl(formData.githubRepoUrl);
    if (repoErr) {
      errors.githubRepoUrl = repoErr;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!validate()) return;

    const finalSkills = [...requiredSkills];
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
      const data = await projectService.createProject({
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        requiredSkills: finalSkills,
        teamSize: Number(formData.teamSize),
        githubRepoUrl: formData.githubRepoUrl.trim(),
      });

      showToast("Project published successfully!", "success");
      navigate(`/projects/${data.project._id}`);
    } catch (error) {
      const message = getApiErrorMessage(error, "Failed to create project.");
      setApiError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to="/explore"
            className="btn btn-secondary btn-sm"
            style={{ marginBottom: "10px" }}
          >
            <ArrowLeft size={15} />
            <span>Back to Explore</span>
          </Link>
          <h1 className="page-title">Publish a Project Idea</h1>
          <p className="page-subtitle">
            Share what you are building and specify the skills you need on your
            team.
          </p>
        </div>
      </div>

      <div className="card project-form-card">
        {apiError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="proj-title" className="form-label">
              Project Title
            </label>
            <input
              id="proj-title"
              type="text"
              className="form-input"
              placeholder="e.g. CampusRide – Student Carpooling Platform"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
            />
            {fieldErrors.title && (
              <p className="form-error">{fieldErrors.title}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="proj-desc" className="form-label">
              Project Description
            </label>
            <textarea
              id="proj-desc"
              className="form-textarea"
              placeholder="Describe the problem you are solving, key goals, and what collaborators will work on..."
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
            />
            {fieldErrors.description && (
              <p className="form-error">{fieldErrors.description}</p>
            )}
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="proj-category" className="form-label">
                Category
              </label>
              <select
                id="proj-category"
                className="form-select"
                value={formData.category}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    category: e.target.value,
                  }))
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
              <label htmlFor="proj-team-size" className="form-label">
                Maximum Team Size (including you)
              </label>
              <input
                id="proj-team-size"
                type="number"
                min={2}
                max={50}
                className="form-input"
                value={formData.teamSize}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    teamSize: e.target.value,
                  }))
                }
              />
              {fieldErrors.teamSize && (
                <p className="form-error">{fieldErrors.teamSize}</p>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="proj-github-url" className="form-label">
              <span className="meta-item">
                <Github size={15} /> GitHub Repository URL (Optional)
              </span>
            </label>
            <input
              id="proj-github-url"
              type="url"
              className="form-input"
              placeholder="https://github.com/username/repository"
              value={formData.githubRepoUrl}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  githubRepoUrl: e.target.value,
                }))
              }
            />
            {fieldErrors.githubRepoUrl ? (
              <p className="form-error">{fieldErrors.githubRepoUrl}</p>
            ) : (
              <p className="form-hint">
                Shared only inside the private Project Workspace with accepted
                team members.
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="proj-skills" className="form-label">
              Required Skills
            </label>
            <div className="skill-input-row">
              <input
                id="proj-skills"
                type="text"
                className="form-input"
                placeholder="e.g. React, MongoDB, Figma"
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
              Add skills one by one or separated by commas.
            </p>
            {requiredSkills.length > 0 && (
              <div className="skills-list" style={{ marginTop: "8px" }}>
                {requiredSkills.map((skill) => (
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

          <div
            style={{
              display: "flex",
              gap: "10px",
              justifyContent: "flex-end",
              marginTop: "20px",
            }}
          >
            <Link to="/explore" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <FolderPlus size={17} />
              <span>{submitting ? "Publishing..." : "Publish Project"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProject;
