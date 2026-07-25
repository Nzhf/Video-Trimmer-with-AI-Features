/**
 * server.js
 * Main entry point for the Video Trimmer Backend.
 * Handles server initialization, middleware configuration, and route registration.
 */

// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const videoRoutes = require('./routes/video.routes');
const aiRoutes = require('./routes/ai.routes');  // AI Features

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
// CORS: In production, restrict to the Vercel frontend domain.
// Set ALLOWED_ORIGINS env var to a comma-separated list of allowed origins.
const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:5173'];
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
    console.log('[Server] Created uploads directory');
}

// **NEW: Automatic cleanup function for old files**
const cleanupOldFiles = () => {
    const ONE_HOUR = 60 * 60 * 1000;

    fs.readdir(uploadsDir, (err, files) => {
        if (err) {
            console.error('[Cleanup] Error reading uploads directory:', err);
            return;
        }

        files.forEach(file => {
            const filePath = path.join(uploadsDir, file);

            fs.stat(filePath, (err, stats) => {
                if (err) return;

                const fileAge = Date.now() - stats.mtimeMs;

                if (fileAge > ONE_HOUR) {
                    fs.unlink(filePath, (err) => {
                        if (!err) {
                            console.log(`[Cleanup] ✓ Deleted old file: ${file}`);
                        } else {
                            console.error(`[Cleanup] ✗ Failed to delete ${file}:`, err.message);
                        }
                    });
                }
            });
        });
    });
};

// Run cleanup every 30 minutes to keep ephemeral disk usage low
setInterval(cleanupOldFiles, 30 * 60 * 1000);
console.log('[Server] Automatic file cleanup scheduled (every 30 minutes)');

// API Routes
app.use('/api/video', videoRoutes);
app.use('/api/ai', aiRoutes);  // AI Features Routes

// Health check
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        message: 'Video Trimmer API is running',
        timestamp: new Date().toISOString()
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('[Error]', err.stack);
    res.status(500).json({
        message: 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Uploads directory: ${uploadsDir}`);
});