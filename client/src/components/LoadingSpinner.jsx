const LoadingSpinner = ({ message = "Loading..." }) => {
  return (
    <div className="spinner-wrapper" role="status" aria-live="polite">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
};

export const ProjectGridSkeleton = ({ count = 6 }) => {
  return (
    <div className="projects-grid">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="project-card">
          <div>
            <div className="project-card-top">
              <div
                className="skeleton"
                style={{ width: "90px", height: "22px" }}
              />
              <div
                className="skeleton"
                style={{ width: "60px", height: "22px" }}
              />
            </div>
            <div
              className="skeleton"
              style={{ width: "80%", height: "24px", marginTop: "14px" }}
            />
            <div
              className="skeleton"
              style={{ width: "100%", height: "14px", marginTop: "12px" }}
            />
            <div
              className="skeleton"
              style={{ width: "92%", height: "14px", marginTop: "8px" }}
            />
            <div
              className="skeleton"
              style={{ width: "65%", height: "14px", marginTop: "8px" }}
            />
          </div>
          <div
            className="skeleton"
            style={{ width: "100%", height: "34px", marginTop: "16px" }}
          />
        </div>
      ))}
    </div>
  );
};

export default LoadingSpinner;
