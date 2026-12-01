import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  Send,
  Clock,
  CheckCircle2,
  FolderPlus,
  Compass,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { projectService } from "../services/projectService";
import { requestService } from "../services/requestService";
import { getApiErrorMessage } from "../services/api";
import ProjectCard from "../components/ProjectCard";
import { ProjectGridSkeleton } from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const Dashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    createdProjects: 0,
    totalApplications: 0,
    pendingApplications: 0,
    acceptedApplications: 0,
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      if (!user?._id) return;
      setLoading(true);
      setError("");

      try {
        const [creatorProjects, myRequestsData, recentData] = await Promise.all([
          projectService.getCreatorProjects(user._id),
          requestService.getMyRequests(),
          projectService.getProjects({ page: 1, limit: 6 }),
        ]);

        if (!active) return;

        const myRequests = myRequestsData.requests || [];
        setStats({
          createdProjects: creatorProjects.length,
          totalApplications: myRequests.length,
          pendingApplications: myRequests.filter(
            (req) => req.status === "Pending"
          ).length,
          acceptedApplications: myRequests.filter(
            (req) => req.status === "Accepted"
          ).length,
        });
        setRecentProjects(recentData.projects || []);
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, "Failed to load dashboard summary.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [user?._id]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}!</h1>
          <p className="page-subtitle">
            Here is an overview of your projects, applications, and recent team
            ideas.
          </p>
        </div>

        <div className="dashboard-quick-actions">
          <Link to="/explore" className="btn btn-secondary">
            <Compass size={17} />
            <span>Explore Projects</span>
          </Link>
          <Link to="/projects/create" className="btn btn-primary">
            <FolderPlus size={17} />
            <span>Create Project</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      {/* Real-time Stats Cards */}
      <section className="stats-grid" aria-label="Activity summary">
        <div className="stat-card">
          <div>
            <p className="stat-label">Projects Created</p>
            <p className="stat-value">
              {loading ? "–" : stats.createdProjects}
            </p>
          </div>
          <span className="stat-icon stat-icon-indigo">
            <FolderKanban size={20} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <p className="stat-label">Applications Submitted</p>
            <p className="stat-value">
              {loading ? "–" : stats.totalApplications}
            </p>
          </div>
          <span className="stat-icon stat-icon-violet">
            <Send size={20} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <p className="stat-label">Pending Applications</p>
            <p className="stat-value">
              {loading ? "–" : stats.pendingApplications}
            </p>
          </div>
          <span className="stat-icon stat-icon-amber">
            <Clock size={20} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <p className="stat-label">Accepted Applications</p>
            <p className="stat-value">
              {loading ? "–" : stats.acceptedApplications}
            </p>
          </div>
          <span className="stat-icon stat-icon-green">
            <CheckCircle2 size={20} />
          </span>
        </div>
      </section>

      {/* Recently Added Projects */}
      <section>
        <div className="section-title-row">
          <h2>Recently Added Projects</h2>
          <Link to="/explore" className="btn btn-soft btn-sm">
            View All Projects
          </Link>
        </div>

        {loading ? (
          <ProjectGridSkeleton count={3} />
        ) : recentProjects.length === 0 ? (
          <EmptyState
            title="No projects published yet"
            description="Be the first student to publish a project idea and invite collaborators."
            action={
              <Link to="/projects/create" className="btn btn-primary">
                <FolderPlus size={16} />
                <span>Create First Project</span>
              </Link>
            }
          />
        ) : (
          <div className="projects-grid">
            {recentProjects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
