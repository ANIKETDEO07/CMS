import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../config/logger.js';
import { processUploadedFiles, deleteUploadedFiles } from '../middleware/upload.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upload files for complaint
export const uploadComplaintFiles = async (req, res) => {
  try {
    const files = processUploadedFiles(req.files);
    
    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    logger.info(`Files uploaded for complaint by user: ${req.user.email}`, {
      userId: req.user._id,
      fileCount: files.length,
      files: files.map(f => f.originalName)
    });

    res.json({
      success: true,
      message: 'Files uploaded successfully',
      data: { files }
    });
  } catch (error) {
    logger.error('File upload error:', error);
    res.status(500).json({
      success: false,
      message: 'File upload failed'
    });
  }
};

// Get file info
export const getFileInfo = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.cwd(), 'uploads', 'complaints', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    const stats = fs.statSync(filePath);
    
    res.json({
      success: true,
      data: {
        filename,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        url: `/uploads/complaints/${filename}`
      }
    });
  } catch (error) {
    logger.error('Get file info error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get file info'
    });
  }
};

// Download file
export const downloadFile = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.cwd(), 'uploads', 'complaints', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Set appropriate headers
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    logger.info(`File downloaded: ${filename}`, {
      userId: req.user._id,
      ip: req.ip
    });
  } catch (error) {
    logger.error('File download error:', error);
    res.status(500).json({
      success: false,
      message: 'File download failed'
    });
  }
};

// Delete file
export const deleteFile = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.cwd(), 'uploads', 'complaints', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    fs.unlinkSync(filePath);

    logger.info(`File deleted: ${filename}`, {
      userId: req.user._id,
      deletedBy: req.user.email
    });

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    logger.error('File deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'File deletion failed'
    });
  }
};

// Get storage statistics
export const getStorageStats = async (req, res) => {
  try {
    const uploadsDir = path.join(process.cwd(), 'uploads', 'complaints');
    
    if (!fs.existsSync(uploadsDir)) {
      return res.json({
        success: true,
        data: {
          totalFiles: 0,
          totalSize: 0,
          files: []
        }
      });
    }

    const files = fs.readdirSync(uploadsDir);
    let totalSize = 0;
    const fileStats = [];

    for (const file of files) {
      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      totalSize += stats.size;
      fileStats.push({
        filename: file,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      });
    }

    res.json({
      success: true,
      data: {
        totalFiles: files.length,
        totalSize,
        totalSizeMB: (totalSize / 1024 / 1024).toFixed(2),
        files: fileStats
      }
    });
  } catch (error) {
    logger.error('Get storage stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get storage statistics'
    });
  }
};
