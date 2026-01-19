/**
 * ffmpegHelper.js
 * Utility functions for interacting with FFmpeg.
 * Handles extracting metadata and trimming video files.
 */

const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const ffmpegPath = require('ffmpeg-static');
const ffprobePath = require('ffprobe-static');

// Set the paths explicitly
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath.path);

/**
 * Retrieves metadata for a video file.
 * @param {string} filePath - Absolute path to the video file.
 * @returns {Promise<Object>} - Promise resolving to metadata object (duration, format, etc).
 */
const getVideoMetadata = (filePath) => {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) {
                return reject(err);
            }
            resolve({
                duration: metadata.format.duration,
                format: metadata.format.format_name,
                size: metadata.format.size,
            });
        });
    });
};

/**
 * Trims a video file based on start and end times.
 * @param {string} inputPath - Path to source video.
 * @param {string} outputPath - Path to save processed video.
 * @param {number} startTime - Start time in seconds.
 * @param {number} endTime - End time in seconds.
 * @returns {Promise<string>} - Resolves with outputPath on success.
 */
const trimVideo = (inputPath, outputPath, startTime, endTime) => {
    return new Promise((resolve, reject) => {
        const start = Number(startTime);
        const end = Number(endTime);
        const duration = end - start;

        console.log(`[Trim] Starting: ${inputPath} -> ${outputPath}`);
        console.log(`[Trim] Times: ${start.toFixed(2)}s to ${end.toFixed(2)}s (Duration: ${duration.toFixed(2)}s)`);

        ffmpeg(inputPath)
            .inputOptions([`-ss ${start}`])
            .outputOptions([
                `-t ${duration}`,
                '-c copy',
                '-movflags +faststart',
                '-avoid_negative_ts make_zero'
            ])
            .output(outputPath)
            .on('start', (commandLine) => {
                console.log('[Trim] FFmpeg command: ' + commandLine);
            })
            .on('end', () => {
                console.log(`[Trim] ✓ Finished successfully. Output file: ${outputPath}`);
                
                // **FIX: Add delay to ensure FFmpeg releases file handle**
                setTimeout(() => {
                    if (fs.existsSync(outputPath)) {
                        const stats = fs.statSync(outputPath);
                        console.log(`[Trim] File verified: ${stats.size} bytes`);
                        resolve(outputPath);
                    } else {
                        console.error('[Trim] ERROR: Output file was not created!');
                        reject(new Error('Output file was not created after FFmpeg processing'));
                    }
                }, 1000); // 1 second delay
            })
            .on('error', (err, stdout, stderr) => {
                console.error('[Trim] ✗ FFmpeg Error:', err.message);
                if (stderr) console.error('[Trim] stderr:', stderr);
                reject(err);
            })
            .run();
    });
};

module.exports = {
    getVideoMetadata,
    trimVideo
};