/**
 * aiApi.js
 * 
 * PURPOSE: Frontend API client for AI features
 * 
 * Provides functions to interact with backend AI endpoints for:
 * - Video transcription (speech-to-text)
 * - AI summarization (text-to-summary)
 */

import axios from 'axios';

// Base API URL — derived from the shared VITE_API_BASE_URL env variable.
// Falls back to localhost for local development.
const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'}/ai`;

/**
 * TASK: Transcribe video audio to text
 * 
 * @param {string} fileId - Video file identifier
 * @returns {Promise<Object>} - { transcription: string, cached: boolean }
 * 
 * This may take 10-30 seconds depending on video length
 */
export const transcribeVideo = async (fileId) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/transcribe`, {
            fileId
        });

        return response.data;
    } catch (error) {
        // Extract error message from response
        const message = error.response?.data?.message || 'Transcription failed';
        throw new Error(message);
    }
};

/**
 * TASK: Generate AI summary from transcription
 * 
 * @param {string} fileId - Video file identifier
 * @param {string} format - Summary format: 'bullets' or 'paragraph'
 * @param {string} transcription - Optional: provide transcription text directly
 * @returns {Promise<Object>} - { summary: string, format: string, cached: boolean }
 * 
 * If transcription is not provided, it will be fetched from cache or fail
 */
export const summarizeVideo = async (fileId, format = 'bullets', transcription = null) => {
    try {
        const payload = {
            fileId,
            format
        };

        // Include transcription if provided
        if (transcription) {
            payload.transcription = transcription;
        }

        const response = await axios.post(`${API_BASE_URL}/summarize`, payload);

        return response.data;
    } catch (error) {
        // Extract error message from response
        const message = error.response?.data?.message || 'Summary generation failed';
        throw new Error(message);
    }
};
