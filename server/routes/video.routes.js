/**
 * video.routes.js
 * Defines API endpoints for video operations.
 */

const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload.middleware');
const { getVideoMetadata, trimVideo } = require('../utils/ffmpegHelper');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

/**
 * POST /api/video/upload
 * Handles video file upload.
 * Returns file ID and metadata.
 */
router.post('/upload', upload.single('video'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const filePath = req.file.path;

        // Extract metadata
        const metadata = await getVideoMetadata(filePath);

        res.json({
            message: 'File uploaded successfully',
            fileId: req.file.filename,
            metadata: {
                duration: metadata.duration,
                format: metadata.format,
                size: metadata.size,
                originalName: req.file.originalname
            }
        });

    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ message: 'Upload failed', error: error.message });
    }
});

/**
 * POST /api/video/trim
 * Trims the video based on start and end times.
 */
router.post('/trim', async (req, res) => {
    const { fileId, start, end } = req.body;

    console.log(`[API] /trim request: fileId=${fileId}, start=${start}, end=${end}`);

    if (!fileId || start === undefined || end === undefined) {
        return res.status(400).json({ message: 'Missing required parameters: fileId, start, end' });
    }

    const inputPath = path.join(__dirname, '../uploads', fileId);
    const outputFilename = `trimmed-${uuidv4()}${path.extname(fileId)}`;
    const outputPath = path.join(__dirname, '../uploads', outputFilename);

    try {
        // Validate file exists
        if (!fs.existsSync(inputPath)) {
            console.error(`[API] Input file not found: ${inputPath}`);
            return res.status(404).json({ message: 'File not found' });
        }

        console.log(`[API] Input file verified: ${inputPath}`);

        // Perform trimming
        await trimVideo(inputPath, outputPath, start, end);

        // Verify output file exists
        if (!fs.existsSync(outputPath)) {
            console.error(`[API] Output file not created: ${outputPath}`);
            return res.status(500).json({ message: 'Failed to create trimmed file' });
        }

        console.log(`[API] ✓ Trim complete: ${outputFilename}`);
        res.json({
            message: 'Processing complete',
            processedFileId: outputFilename,
            downloadUrl: `/api/video/download/${outputFilename}`
        });

    } catch (error) {
        console.error('[API] ✗ Trim Error:', error.message);
        res.status(500).json({ message: 'Video processing failed', error: error.message });
    }
});

/**
 * GET /api/video/download/:fileId
 * Downloads the requested file using streaming (more reliable).
 */
router.get('/download/:fileId', (req, res) => {
    const fileId = req.params.fileId;
    const filePath = path.join(__dirname, '../uploads', fileId);

    console.log(`[Download] Request for: ${fileId}`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
        console.error(`[Download] File not found: ${filePath}`);
        
        // Debug: List all files
        try {
            const files = fs.readdirSync(path.join(__dirname, '../uploads'));
            console.log('[Download] Available files:', files);
        } catch (err) {
            console.error('[Download] Cannot read uploads dir:', err);
        }
        
        return res.status(404).json({ 
            message: 'File not found',
            requestedFile: fileId
        });
    }

    try {
        // Get file stats
        const stats = fs.statSync(filePath);
        console.log(`[Download] File found, size: ${stats.size} bytes`);

        // Set response headers
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', stats.size);
        res.setHeader('Content-Disposition', `attachment; filename="${fileId}"`);

        // Create read stream and pipe to response
        const fileStream = fs.createReadStream(filePath);
        
        fileStream.on('open', () => {
            console.log('[Download] Stream opened, sending file...');
        });

        fileStream.on('error', (err) => {
            console.error('[Download] Stream error:', err);
            if (!res.headersSent) {
                res.status(500).json({ message: 'Error reading file', error: err.message });
            }
        });

        fileStream.on('end', () => {
            console.log('[Download] ✓ Stream completed successfully');
            
            // Delete file after successful stream
            setTimeout(() => {
                try {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                        console.log(`[Cleanup] ✓ Deleted: ${fileId}`);
                    }
                } catch (cleanupErr) {
                    console.error(`[Cleanup] Failed to delete: ${cleanupErr.message}`);
                }
            }, 3000); // Wait 3 seconds before deleting
        });

        // Pipe the file to response
        fileStream.pipe(res);

    } catch (err) {
        console.error('[Download] Error:', err);
        if (!res.headersSent) {
            res.status(500).json({ message: 'Download failed', error: err.message });
        }
    }
});

module.exports = router;