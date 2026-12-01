import { Link } from "react-router-dom";
import {
  Compass,
  FolderPlus,
  Users,
  Search,
  CheckCircle2,
  Mail,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Landing = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="public-content">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container hero-inner">
          <div className="hero-pill">
            <Sparkles size={15} />
            <span>TeamUp – Find Your Project Teammates</span>
          </div>

          <h1 className="hero-title">Great Ideas Deserve Great Teams.</h1>

          <p className="hero-description">
            Connect with ambitious students across engineering, design, research,
            and business. Publish your project idea, discover initiatives that
            match your skills, and build real products together.
          </p>

          <div className="hero-actions">
            <Link to="/explore" className="btn btn-primary btn-lg">
              <Compass size={18} />
              <span>Explore Projects</span>
            </Link>
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="btn btn-secondary btn-lg"
            >
              <span>{isAuthenticated ? "Go to Dashboard" : "Get Started"}</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="section-header">
            <h2>How It Works</h2>
            <p>
              Go from an idea in your notebook to a multidisciplinary student
              team in three simple steps.
            </p>
          </div>

          <div className="steps-grid">
            <div className="card landing-card">
              <div className="step-number">1</div>
              <h3>Create Your Student Profile</h3>
              <p>
                Sign up with your skills and interests so project creators know
                what strengths you bring to the table.
              </p>
            </div>

            <div className="card landing-card">
              <div className="step-number">2</div>
              <h3>Publish or Explore Projects</h3>
              <p>
                Post your own project idea with required skills and team size, or
                search open projects by category and tech stack.
              </p>
            </div>

            <div className="card landing-card">
              <div className="step-number">3</div>
              <h3>Apply & Form Your Team</h3>
              <p>
                Send a short pitch to join a team. Creators review applicants,
                accept teammates, and track open spots automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-section landing-section-alt">
        <div className="landing-container">
          <div className="section-header">
            <h2>Built for Student Collaboration</h2>
            <p>
              Everything you need to launch hackathon, capstone, and startup
              teams cleanly.
            </p>
          </div>

          <div className="features-grid">
            <div className="card landing-card">
              <div className="feature-icon">
                <Search size={20} />
              </div>
              <h3>Smart Skill & Category Discovery</h3>
              <p>
                Filter open projects by Technology, Design, Business, Research,
                or Social Impact and search directly by required skills.
              </p>
            </div>

            <div className="card landing-card">
              <div className="feature-icon">
                <FolderPlus size={20} />
              </div>
              <h3>Team Capacity Management</h3>
              <p>
                Set your maximum team size. TeamUp automatically closes your
                listing once your team reaches capacity.
              </p>
            </div>

            <div className="card landing-card">
              <div className="feature-icon">
                <Mail size={20} />
              </div>
              <h3>Automated Email Updates</h3>
              <p>
                Creators are notified when students apply, and applicants receive
                status updates when requests are accepted or rejected.
              </p>
            </div>
          </div>

          <div
            style={{
              marginTop: "36px",
              display: "flex",
              justifyContent: "center",
              gap: "24px",
              flexWrap: "wrap",
              color: "var(--text-secondary)",
              fontSize: "0.92rem",
            }}
          >
            <span className="meta-item">
              <CheckCircle2 size={16} color="#15803d" /> JWT-secured accounts
            </span>
            <span className="meta-item">
              <CheckCircle2 size={16} color="#15803d" /> Duplicate-application
              protection
            </span>
            <span className="meta-item">
              <CheckCircle2 size={16} color="#15803d" /> Track applications in
              one dashboard
            </span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="brand-logo" style={{ fontSize: "1rem" }}>
            <span
              className="brand-badge"
              style={{ width: "28px", height: "28px", borderRadius: "8px" }}
            >
              <Users size={15} />
            </span>
            <span>TeamUp – Find Your Project Teammates</span>
          </div>
          <span>
            Built with React, Express, MongoDB &amp; Node.js •{" "}
            {new Date().getFullYear()}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
