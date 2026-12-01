import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

const NotFound = () => {
  return (
    <div className="auth-page">
      <div className="empty-state" style={{ maxWidth: "480px", width: "100%" }}>
        <div className="empty-state-icon">
          <Compass size={26} />
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: "2rem" }}>404</h1>
        <h3>Page Not Found</h3>
        <p>
          The page you are looking for doesn&apos;t exist or may have been moved.
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <Link to="/" className="btn btn-secondary">
            <ArrowLeft size={16} />
            <span>Back Home</span>
          </Link>
          <Link to="/explore" className="btn btn-primary">
            <Compass size={16} />
            <span>Explore Projects</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
