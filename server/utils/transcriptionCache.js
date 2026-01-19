/**
 * transcriptionCache.js
 * 
 * PURPOSE: In-memory cache for transcriptions and summaries
 * 
 * This cache prevents duplicate API calls for the same video, saving quota
 * and improving response times. Cache entries expire after 1 hour.
 */

/**
 * Cache Structure:
 * {
 *   'video-fileId': {
 *     transcription: 'Full text...',
 *     summaries: {
 *       bullets: 'Bullet summary...',
 *       paragraph: 'Paragraph summary...'
 *     },
 *     timestamp: 1234567890
 *   }
 * }
 */
const cache = new Map();

// Cache expiration time (1 hour in milliseconds)
const CACHE_EXPIRATION = 60 * 60 * 1000;

/**
 * Get cached transcription for a video
 * 
 * @param {string} fileId - Video file identifier
 * @returns {string|null} - Cached transcription or null if not found/expired
 */
const getTranscription = (fileId) => {
    const entry = cache.get(fileId);

    if (!entry) {
        return null;
    }

    // Check expiration
    if (Date.now() - entry.timestamp > CACHE_EXPIRATION) {
        console.log(`[Cache] Expired entry removed: ${fileId}`);
        cache.delete(fileId);
        return null;
    }

    console.log(`[Cache] Hit for transcription: ${fileId}`);
    return entry.transcription;
};

/**
 * Get cached summary for a video
 * 
 * @param {string} fileId - Video file identifier
 * @param {string} format - Summary format: 'bullets' or 'paragraph'
 * @returns {string|null} - Cached summary or null if not found
 */
const getSummary = (fileId, format) => {
    const entry = cache.get(fileId);

    if (!entry || !entry.summaries) {
        return null;
    }

    // Check expiration
    if (Date.now() - entry.timestamp > CACHE_EXPIRATION) {
        cache.delete(fileId);
        return null;
    }

    const summary = entry.summaries[format];
    if (summary) {
        console.log(`[Cache] Hit for ${format} summary: ${fileId}`);
    }

    return summary || null;
};

/**
 * Store transcription in cache
 * 
 * @param {string} fileId - Video file identifier
 * @param {string} transcription - Transcription text
 */
const setTranscription = (fileId, transcription) => {
    const existing = cache.get(fileId) || { summaries: {} };

    cache.set(fileId, {
        ...existing,
        transcription,
        timestamp: Date.now()
    });

    console.log(`[Cache] Stored transcription: ${fileId} (${transcription.length} chars)`);
};

/**
 * Store summary in cache
 * 
 * @param {string} fileId - Video file identifier
 * @param {string} format - Summary format: 'bullets' or 'paragraph'
 * @param {string} summary - Summary text
 */
const setSummary = (fileId, format, summary) => {
    const existing = cache.get(fileId) || { summaries: {} };

    cache.set(fileId, {
        ...existing,
        summaries: {
            ...existing.summaries,
            [format]: summary
        },
        timestamp: Date.now()
    });

    console.log(`[Cache] Stored ${format} summary: ${fileId}`);
};

/**
 * Clear all cache entries (for maintenance)
 */
const clearCache = () => {
    const size = cache.size;
    cache.clear();
    console.log(`[Cache] Cleared ${size} entries`);
};

/**
 * Clean up expired cache entries (run periodically)
 */
const cleanupExpired = () => {
    const now = Date.now();
    let cleaned = 0;

    for (const [fileId, entry] of cache.entries()) {
        if (now - entry.timestamp > CACHE_EXPIRATION) {
            cache.delete(fileId);
            cleaned++;
        }
    }

    if (cleaned > 0) {
        console.log(`[Cache] Cleanup: removed ${cleaned} expired entries`);
    }
};

// Auto-cleanup every 30 minutes
setInterval(cleanupExpired, 30 * 60 * 1000);

module.exports = {
    getTranscription,
    getSummary,
    setTranscription,
    setSummary,
    clearCache
};
