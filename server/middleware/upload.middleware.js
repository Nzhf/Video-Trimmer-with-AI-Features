/**
 * upload.middleware.js
 * handles file upload configuration using Multer.
 * Ensures only valid video files are uploaded and enforces size limits.
 */

const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Configure storage strategy
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Store files in the 'uploads' directory
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Generate a unique filename to prevent collisions
        // Preservation of original extension is crucial for FFmpeg
        const uniqueSuffix = uuidv4();
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter to only allow video files
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'video/mp4',
        'video/quicktime', // .mov
        'video/x-msvideo', // .avi
        'video/webm',
        'video/x-matroska' // .mkv
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        // Reject file
        cb(new Error('Invalid file type. Only MP4, MOV, AVI, WebM, and MKV are allowed.'), false);
    }
};

// Initialize multer upload middleware
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024 // 100MB limit (reduced for cloud hosting memory constraints)
    }
});

module.exports = upload;
