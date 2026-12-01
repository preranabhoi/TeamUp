import { Download, Trash2, FileText, User, Calendar } from "lucide-react";

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getExtensionLabel = (filename = "") => {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop().toUpperCase() : "FILE";
};

const FileCard = ({
  file,
  canDelete,
  downloading,
  onDownload,
  onDeleteRequest,
}) => {
  const extLabel = getExtensionLabel(file.originalName);

  return (
    <article className="request-card file-card">
      <div className="request-card-header">
        <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
          <span className="stat-icon stat-icon-indigo">
            <FileText size={20} />
          </span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <strong style={{ wordBreak: "break-word" }}>
                {file.originalName}
              </strong>
              <span className="badge badge-category">{extLabel}</span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px",
                marginTop: "6px",
                fontSize: "0.84rem",
                color: "var(--text-muted)",
              }}
            >
              <span>{formatBytes(file.size)}</span>
              <span className="meta-item">
                <User size={13} />
                {file.uploadedBy?.name || "Teammate"}
              </span>
              {file.createdAt && (
                <span className="meta-item">
                  <Calendar size={13} />
                  {new Date(file.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="request-actions">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={downloading}
            onClick={() => onDownload(file)}
          >
            <Download size={15} />
            <span>{downloading ? "Downloading..." : "Download"}</span>
          </button>

          {canDelete && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => onDeleteRequest(file)}
            >
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default FileCard;
