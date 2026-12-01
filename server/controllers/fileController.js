import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import ProjectFile from "../models/ProjectFile.js";
import {
  deleteStoredFile,
  resolveSafeFilePath,
  sanitizeDownloadFilename,
} from "../services/storageService.js";
import { notifyProjectMembers } from "../services/notificationService.js";

const formatSafeFile = (fileDoc) => ({
  _id: fileDoc._id,
  project: fileDoc.project,
  uploadedBy: fileDoc.uploadedBy,
  originalName: fileDoc.originalName,
  mimeType: fileDoc.mimeType,
  size: fileDoc.size,
  createdAt: fileDoc.createdAt,
});

/**
 * @desc    Upload a file to an authorized project workspace
 * @route   POST /api/projects/:projectId/files
 * @access  Private (Creator or Accepted Member)
 */
export const uploadProjectFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file to upload.",
      });
    }

    const project = req.workspaceProject;
    const relativeStoragePath = path.join(
      String(project._id),
      req.file.filename
    );

    const projectFile = await ProjectFile.create({
      project: project._id,
      uploadedBy: req.user._id,
      originalName: path.basename(req.file.originalname),
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: relativeStoragePath,
    });

    await projectFile.populate("uploadedBy", "name email");

    // Notify other workspace members & creator
    await notifyProjectMembers({
      project,
      actorId: req.user._id,
      type: "NEW_FILE_UPLOADED",
      title: "New file shared",
      message: `${req.user.name} uploaded "${projectFile.originalName}" to ${project.title}.`,
    });

    res.status(201).json({
      success: true,
      message: "File uploaded successfully",
      file: formatSafeFile(projectFile),
    });
  } catch (error) {
    if (req.file?.filename && req.workspaceProject?._id) {
      await deleteStoredFile(
        path.join(String(req.workspaceProject._id), req.file.filename)
      );
    }
    next(error);
  }
};

/**
 * @desc    List all files uploaded to an authorized project workspace
 * @route   GET /api/projects/:projectId/files
 * @access  Private (Creator or Accepted Member)
 */
export const getProjectFiles = async (req, res, next) => {
  try {
    const files = await ProjectFile.find({ project: req.params.projectId })
      .populate("uploadedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      files: files.map(formatSafeFile),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Securely download a file from an authorized project workspace
 * @route   GET /api/projects/:projectId/files/:fileId/download
 * @access  Private (Creator or Accepted Member)
 */
export const downloadProjectFile = async (req, res, next) => {
  try {
    const { projectId, fileId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID format",
      });
    }

    const fileDoc = await ProjectFile.findOne({
      _id: fileId,
      project: projectId,
    });

    if (!fileDoc) {
      return res.status(404).json({
        success: false,
        message: "File not found in this project",
      });
    }

    const safePath = resolveSafeFilePath(fileDoc.storagePath);
    if (!fs.existsSync(safePath)) {
      return res.status(404).json({
        success: false,
        message: "Stored file could not be found on the server",
      });
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.download(
      safePath,
      sanitizeDownloadFilename(fileDoc.originalName)
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an uploaded file (uploader or project creator only)
 * @route   DELETE /api/projects/:projectId/files/:fileId
 * @access  Private (Uploader or Creator)
 */
export const deleteProjectFile = async (req, res, next) => {
  try {
    const { projectId, fileId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID format",
      });
    }

    const fileDoc = await ProjectFile.findOne({
      _id: fileId,
      project: projectId,
    });

    if (!fileDoc) {
      return res.status(404).json({
        success: false,
        message: "File not found in this project",
      });
    }

    const isUploader =
      fileDoc.uploadedBy.toString() === req.user._id.toString();
    const isCreator = req.workspaceRole === "creator";

    if (!isUploader && !isCreator) {
      return res.status(403).json({
        success: false,
        message:
          "Only the file uploader or the project creator can delete this file",
      });
    }

    await deleteStoredFile(fileDoc.storagePath);
    await fileDoc.deleteOne();

    res.status(200).json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
