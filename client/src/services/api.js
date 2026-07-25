/**
 * api.js
 * Axios instance configuration and API methods for video operations.
 */

import axios from 'axios';

// Create axios instance with base URL
// Uses VITE_API_BASE_URL from environment for production (Render),
// falls back to localhost for local development.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

/**
 * Uploads a video file to the server.
 * @param {File} file - The video file object.
 * @param {Function} onProgress - Callback for upload progress (0-100).
 * @returns {Promise<Object>} - Response data containing fileId and metadata.
 */
export const uploadVideo = async (file, onProgress) => {
    const formData = new FormData();
    formData.append('video', file);

    try {
        const response = await api.post('/video/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                if (onProgress) onProgress(percentCompleted);
            },
        });
        return response.data;
    } catch (error) {
        // **IMPROVED: Better error handling**
        if (error.response) {
            // Server responded with error
            throw new Error(error.response.data.message || 'Upload failed');
        } else if (error.request) {
            // No response from server
            throw new Error('No response from server. Please check your connection.');
        } else {
            // Other errors
            throw new Error('Upload failed: ' + error.message);
        }
    }
};

/**
 * Sends a request to trim a video.
 * @param {string} fileId - The ID of the uploaded file.
 * @param {number} start - Start time in seconds.
 * @param {number} end - End time in seconds.
 * @returns {Promise<Object>} - Response data containing processedFileId.
 */
export const trimVideo = async (fileId, start, end) => {
    try {
        const response = await api.post('/video/trim', { fileId, start, end });
        return response.data;
    } catch (error) {
        if (error.response) {
            throw new Error(error.response.data.message || 'Processing failed');
        } else if (error.request) {
            throw new Error('No response from server. Please check your connection.');
        } else {
            throw new Error('Processing failed: ' + error.message);
        }
    }
};

/**
 * Downloads a trimmed video file as a blob.
 * @param {string} filename - The filename of the trimmed video.
 * @returns {Promise<Blob>} - The video file as a blob.
 */
export const downloadTrimmedVideo = async (filename) => {
    try {
        const response = await api.get(`/video/download/${filename}`, {
            responseType: 'blob',
            timeout: 60000, // **NEW: 60 second timeout for large files**
        });
        return response.data;
    } catch (error) {
        if (error.response) {
            throw new Error(error.response.data?.message || 'Download failed');
        } else if (error.request) {
            throw new Error('Download failed. Please check your connection.');
        } else {
            throw new Error('Download failed: ' + error.message);
        }
    }
};

export default api;