import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, LogOut, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./notifications/NotificationBell";

const Navbar = ({ onToggleSidebar }) => {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getInitials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";

  return (
    <header className="navbar">
      <div className="navbar-left">
        {isAuthenticated && (
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
        )}

        <Link to={isAuthenticated ? "/dashboard" : "/"} className="brand-logo">
          <span className="brand-badge">
            <Users size={18} />
          </span>
          <span>TeamUp</span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          <NavLink
            to="/explore"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            Explore Projects
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/projects/create"
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                Create Project
              </NavLink>
            </>
          )}
        </nav>
      </div>

      <div className="navbar-actions">
        {isAuthenticated ? (
          <>
            <NotificationBell />
            <Link to="/profile" className="user-pill">
              <span className="user-avatar-sm">{getInitials(user?.name)}</span>
              <span className="user-pill-name">{user?.name}</span>
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary btn-sm">
              Log In
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Get Started
            </Link>
          </>
        )}
      </div>
    </header>
  );
};

export default Navbar;
