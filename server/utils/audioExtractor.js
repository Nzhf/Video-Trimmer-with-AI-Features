/**
 * audioExtractor.js
 * 
 * PURPOSE: Extract audio from video files using FFmpeg
 * 
 * This utility converts video files to audio-only MP3 format optimized for
 * speech-to-text transcription. The audio is downsampled to 16kHz mono to
 * reduce file size while maintaining speech quality.
 */

const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

/**
 * Extract audio from a video file
 * 
 * @param {string} videoPath - Absolute path to the input video file
 * @returns {Promise<string>} - Resolves with path to extracted audio file
 * 
 * Audio Specifications:
 * - Format: MP3
 * - Sample Rate: 16kHz (optimal for Whisper)
 * - Channels: Mono (reduces file size)
 * - Codec: libmp3lame
 */
const extractAudio = (videoPath) => {
    return new Promise((resolve, reject) => {
        // Generate unique filename for audio
        const audioFilename = `audio-${uuidv4()}.mp3`;
        const outputPath = path.join(__dirname, '../uploads', audioFilename);

        console.log(`[Audio Extractor] Starting extraction from: ${path.basename(videoPath)}`);

        ffmpeg(videoPath)
            // Remove video stream
            .noVideo()
            // Audio codec settings
            .audioCodec('libmp3lame')
            .audioFrequency(16000)  // 16kHz sample rate
            .audioChannels(1)        // Mono audio
            // Output file
            .output(outputPath)
            // Event: Start
            .on('start', (commandLine) => {
                console.log('[Audio Extractor] FFmpeg command:', commandLine);
            })
            // Event: Success
            .on('end', () => {
                console.log(`[Audio Extractor] Success: ${audioFilename}`);
                resolve(outputPath);
            })
            // Event: Error
            .on('error', (err) => {
                console.error('[Audio Extractor] Error:', err.message);
                reject(err);
            })
            // Execute
            .run();
    });
};

module.exports = {
    extractAudio
};
