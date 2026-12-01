import { Link } from "react-router-dom";
import { Users, Calendar, ArrowRight, User } from "lucide-react";

const ProjectCard = ({ project }) => {
  const isOpen = project.status === "Open";
  const createdDate = project.createdAt
    ? new Date(project.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <article className="project-card">
      <div>
        <div className="project-card-top">
          <span className="badge badge-category">{project.category}</span>
          <span
            className={`badge ${isOpen ? "badge-open" : "badge-closed"}`}
          >
            {project.status}
          </span>
        </div>

        <h3 className="project-card-title" style={{ marginTop: "12px" }}>
          <Link to={`/projects/${project._id}`}>{project.title}</Link>
        </h3>

        <p className="project-card-desc">{project.description}</p>

        {Array.isArray(project.requiredSkills) &&
          project.requiredSkills.length > 0 && (
            <div className="skills-list" style={{ marginTop: "14px" }}>
              {project.requiredSkills.slice(0, 4).map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                </span>
              ))}
              {project.requiredSkills.length > 4 && (
                <span className="skill-chip">
                  +{project.requiredSkills.length - 4} more
                </span>
              )}
            </div>
          )}
      </div>

      <div>
        <div className="project-card-meta">
          <span className="meta-item">
            <User size={14} />
            {project.creator?.name || "Student Creator"}
          </span>
          <span className="meta-item">
            <Users size={14} />
            Team of {project.teamSize}
          </span>
          {createdDate && (
            <span className="meta-item">
              <Calendar size={14} />
              {createdDate}
            </span>
          )}
        </div>

        <div style={{ marginTop: "14px" }}>
          <Link
            to={`/projects/${project._id}`}
            className="btn btn-soft btn-sm"
            style={{ width: "100%" }}
          >
            <span>View Details</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ProjectCard;
