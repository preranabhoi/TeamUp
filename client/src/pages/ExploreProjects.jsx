import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ChevronLeft, ChevronRight, FolderPlus } from "lucide-react";
import { projectService } from "../services/projectService";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SearchBar from "../components/SearchBar";
import CategoryFilter from "../components/CategoryFilter";
import ProjectCard from "../components/ProjectCard";
import { ProjectGridSkeleton } from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";

const ExploreProjects = () => {
  const { isAuthenticated } = useAuth();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Debounce search query (350ms) before hitting backend API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    const fetchProjects = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await projectService.getProjects({
          search: debouncedSearch,
          category,
          status,
          page,
          limit: 9,
        });

        if (!active) return;
        setProjects(data.projects || []);
        setPagination(
          data.pagination || { total: 0, page: 1, limit: 9, totalPages: 1 }
        );
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Failed to load projects."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProjects();
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, status, page]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("");
    setStatus("");
    setPage(1);
  };

  const hasFilters = Boolean(debouncedSearch || category || status);

  return (
    <div className={!isAuthenticated ? "main-content" : ""}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Explore Projects</h1>
          <p className="page-subtitle">
            Discover student-led ideas looking for teammates with your skills.
          </p>
        </div>

        {isAuthenticated && (
          <Link to="/projects/create" className="btn btn-primary">
            <FolderPlus size={17} />
            <span>Create Project</span>
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="filters-panel">
        <div className="filters-top-row">
          <SearchBar value={searchInput} onChange={setSearchInput} />

          <select
            className="status-filter-select"
            value={status}
            onChange={handleStatusChange}
            aria-label="Filter by project status"
          >
            <option value="">All Statuses</option>
            <option value="Open">Open Only</option>
            <option value="Closed">Closed Only</option>
          </select>
        </div>

        <CategoryFilter
          selectedCategory={category}
          onSelectCategory={handleCategoryChange}
        />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <ProjectGridSkeleton count={6} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No matching projects found"
          description={
            hasFilters
              ? "Try clearing your search or selecting a different category or status."
              : "No projects have been created yet."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetFilters}
              >
                Clear All Filters
              </button>
            ) : (
              isAuthenticated && (
                <Link to="/projects/create" className="btn btn-primary">
                  Publish a Project
                </Link>
              )
            )
          }
        />
      ) : (
        <>
          <div className="projects-grid">
            {projects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              <span className="pagination-info">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} projects)
              </span>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ExploreProjects;
