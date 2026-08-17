/**
 * ai.routes.js
 * 
 * PURPOSE: API endpoints for AI-powered features (transcription & summarization)
 * 
 * Endpoints:
 * - POST /api/ai/transcribe - Convert video speech to text
 * - POST /api/ai/summarize  - Generate AI summary from transcription
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { extractAudio } = require('../utils/audioExtractor');
const { transcribeAudio, generateSummary } = require('../utils/groqService');
const cache = require('../utils/transcriptionCache');

/**
 * POST /api/ai/transcribe
 * 
 * TASK: Transcribe video audio to text
 * 
 * Request Body:
 * - fileId: string (video filename)
 * 
 * Response:
 * - transcription: string (full text)
 * - cached: boolean (whether result was from cache)
 * 
 * Process Flow:
 * 1. Check cache for existing transcription
 * 2. Validate video file exists
 * 3. Extract audio from video
 * 4. Send audio to Groq Whisper API
 * 5. Delete temporary audio file
 * 6. Cache and return result
 */
router.post('/transcribe', async (req, res) => {
    const { fileId } = req.body;

    // Validation: Required fields
    if (!fileId) {
        return res.status(400).json({
            message: 'Missing required parameter: fileId'
        });
    }

    try {
        console.log(`[AI Routes] Transcription request for: ${fileId}`);

        // Check cache first
        const cachedTranscription = cache.getTranscription(fileId);
        if (cachedTranscription) {
            return res.json({
                transcription: cachedTranscription,
                cached: true
            });
        }

        // Validate: Video file exists
        const videoPath = path.join(__dirname, '../uploads', fileId);
        if (!fs.existsSync(videoPath)) {
            return res.status(404).json({
                message: 'Video file not found'
            });
        }

        // Validate: File size (Groq Whisper limit is 25MB for audio files)
        // Since we extract audio, the original video can be slightly larger
        const stats = fs.statSync(videoPath);
        const fileSizeMB = stats.size / (1024 * 1024);

        if (fileSizeMB > 50) {
            return res.status(413).json({
                message: `Video file too large (${fileSizeMB.toFixed(1)}MB). Please use a video under 50MB or trim it first.`,
                currentSize: `${fileSizeMB.toFixed(1)}MB`,
                maxSize: '50MB'
            });
        }

        // Step 1: Extract audio from video
        console.log(`[AI Routes] Extracting audio...`);
        const audioPath = await extractAudio(videoPath);

        let transcription;
        try {
            // Step 2: Transcribe audio using Groq Whisper
            console.log(`[AI Routes] Transcribing audio...`);
            transcription = await transcribeAudio(audioPath);

            // Step 3: Cache the result
            cache.setTranscription(fileId, transcription);

        } finally {
            // Step 4: Clean up - Delete audio file (always, even if API fails)
            if (fs.existsSync(audioPath)) {
                fs.unlinkSync(audioPath);
                console.log(`[AI Routes] Cleaned up audio file: ${path.basename(audioPath)}`);
            }
        }

        // Success response
        res.json({
            transcription,
            cached: false
        });

    } catch (error) {
        console.error('[AI Routes] Transcription error:', error);

        // Handle specific error types
        if (error.message.includes('rate limit')) {
            return res.status(429).json({
                message: 'Daily API limit reached. Please try again tomorrow.'
            });
        }

        res.status(500).json({
            message: 'Transcription failed. Please try again.',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

/**
 * POST /api/ai/summarize
 * 
 * TASK: Generate AI summary from transcription
 * 
 * Request Body:
 * - fileId: string (video filename) - optional if transcription provided
 * - transcription: string - optional if fileId provided
 * - format: string ('bullets' or 'paragraph') - required
 * 
 * Response:
 * - summary: string (formatted summary)
 * - format: string (confirmed format used)
 * - cached: boolean
 * 
 * Process Flow:
 * 1. Check cache for existing summary in requested format
 * 2. Get transcription (from request, cache, or auto-transcribe)
 * 3. Generate summary using Groq Qwen
 * 4. Cache and return result
 */
router.post('/summarize', async (req, res) => {
    const { fileId, transcription: providedTranscription, format = 'bullets' } = req.body;

    // Validation: Must have either fileId or transcription
    if (!fileId && !providedTranscription) {
        return res.status(400).json({
            message: 'Must provide either fileId or transcription'
        });
    }

    // Validation: Format must be valid
    if (!['bullets', 'paragraph'].includes(format)) {
        return res.status(400).json({
            message: 'Invalid format. Must be "bullets" or "paragraph"'
        });
    }

    try {
        console.log(`[AI Routes] Summary request (${format} format)`);

        // Check cache first (if fileId provided)
        if (fileId) {
            const cachedSummary = cache.getSummary(fileId, format);
            if (cachedSummary) {
                return res.json({
                    summary: cachedSummary,
                    format,
                    cached: true
                });
            }
        }

        // Get transcription text
        let transcriptionText = providedTranscription;

        if (!transcriptionText && fileId) {
            // Try to get from cache
            transcriptionText = cache.getTranscription(fileId);

            // If not in cache, need to auto-transcribe
            if (!transcriptionText) {
                return res.status(400).json({
                    message: 'No transcription available. Please transcribe the video first.'
                });
            }
        }

        // Validate transcription is not empty
        if (!transcriptionText || transcriptionText.trim().length === 0) {
            return res.status(400).json({
                message: 'Transcription text is empty or invalid'
            });
        }

        // Generate summary using Groq Qwen3.6-27b
        console.log(`[AI Routes] Generating ${format} summary...`);
        const summary = await generateSummary(transcriptionText, format);

        // Cache the result (if fileId provided)
        if (fileId) {
            cache.setSummary(fileId, format, summary);
        }

        // Success response
        res.json({
            summary,
            format,
            cached: false
        });

    } catch (error) {
        console.error('[AI Routes] Summary error:', error);

        // Handle specific error types
        if (error.message.includes('rate limit')) {
            return res.status(429).json({
                message: 'Daily API limit reached. Please try again tomorrow.'
            });
        }

        res.status(500).json({
            message: 'Summary generation failed. Please try again.',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;
