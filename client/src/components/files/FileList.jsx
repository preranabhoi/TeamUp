import { useCallback, useEffect, useState } from "react";
import { AlertCircle, FolderOpen } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { fileService } from "../../services/fileService";
import { getApiErrorMessage } from "../../services/api";
import LoadingSpinner from "../LoadingSpinner";
import EmptyState from "../EmptyState";
import ConfirmDialog from "../ConfirmDialog";
import FileUpload from "./FileUpload";
import FileCard from "./FileCard";

const FileList = ({ projectId, isCreator }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [fileToDelete, setFileToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fileService.getProjectFiles(projectId);
      setFiles(data.files || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load shared files."));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleUploaded = (newFile) => {
    if (!newFile) {
      loadFiles();
      return;
    }
    setFiles((prev) => [newFile, ...prev]);
  };

  const handleDownload = async (file) => {
    setDownloadingId(file._id);
    try {
      await fileService.downloadProjectFile(
        projectId,
        file._id,
        file.originalName
      );
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Failed to download file."),
        "error"
      );
    } finally {
      setDownloadingId("");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!fileToDelete) return;
    setDeleting(true);
    try {
      await fileService.deleteProjectFile(projectId, fileToDelete._id);
      setFiles((prev) => prev.filter((f) => f._id !== fileToDelete._id));
      showToast("File deleted successfully.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to delete file."), "error");
    } finally {
      setDeleting(false);
      setFileToDelete(null);
    }
  };

  return (
    <div>
      <FileUpload projectId={projectId} onUploaded={handleUploaded} />

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading project files..." />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No files shared yet"
          description="Upload project specs, mockups, slide decks, or docs for your teammates."
        />
      ) : (
        <div className="list-stack">
          {files.map((file) => {
            const uploaderId = file.uploadedBy?._id || file.uploadedBy;
            const canDelete = Boolean(
              isCreator || (user?._id && uploaderId === user._id)
            );
            return (
              <FileCard
                key={file._id}
                file={file}
                canDelete={canDelete}
                downloading={downloadingId === file._id}
                onDownload={handleDownload}
                onDeleteRequest={setFileToDelete}
              />
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(fileToDelete)}
        title="Delete File"
        message={`Are you sure you want to delete "${fileToDelete?.originalName}"? This cannot be undone.`}
        confirmLabel="Delete File"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setFileToDelete(null)}
      />
    </div>
  );
};

export default FileList;
