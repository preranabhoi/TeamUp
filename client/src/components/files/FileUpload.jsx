import { useRef, useState } from "react";
import { Upload, FileUp, AlertCircle } from "lucide-react";
import { fileService } from "../../services/fileService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "txt",
  "png",
  "jpg",
  "jpeg",
  "webp",
];

const FileUpload = ({ projectId, onUploaded }) => {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError(
        `Unsupported file format (.${ext}). Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`
      );
      setSelectedFile(null);
      e.target.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("File is larger than the 10 MB limit.");
      setSelectedFile(null);
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a file to upload.");
      return;
    }

    setUploading(true);
    setProgress(0);
    setError("");

    try {
      const res = await fileService.uploadProjectFile(
        projectId,
        selectedFile,
        setProgress
      );
      showToast(`"${selectedFile.name}" uploaded successfully!`, "success");
      setSelectedFile(null);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onUploaded?.(res.file);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to upload file.");
      setError(msg);
      showToast(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card" style={{ marginBottom: "20px" }}>
      <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem" }} className="meta-item">
        <FileUp size={18} />
        <span>Share a Project File</span>
      </h3>
      <p className="form-hint" style={{ marginBottom: "14px" }}>
        Max 10 MB. Allowed formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT,
        PNG, JPG, JPEG, WEBP.
      </p>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleUpload} className="file-upload-row">
        <input
          ref={fileInputRef}
          type="file"
          className="form-input"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
          onChange={handleFileChange}
          disabled={uploading}
        />

        <button
          type="submit"
          className="btn btn-primary"
          disabled={uploading || !selectedFile}
        >
          <Upload size={16} />
          <span>{uploading ? `Uploading ${progress}%` : "Upload File"}</span>
        </button>
      </form>

      {uploading && (
        <div className="progress-bar-track" style={{ marginTop: "12px" }}>
          <div
            className="progress-bar-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default FileUpload;
