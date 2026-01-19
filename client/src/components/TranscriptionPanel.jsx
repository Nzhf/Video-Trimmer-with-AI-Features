/**
 * TranscriptionPanel.jsx
 * 
 * PURPOSE: Display video transcription with loading states
 * 
 * Features:
 * - Collapsible panel with smooth animations
 * - Start Transcription button with loading state
 * - Display full transcription text
 * - Copy to clipboard functionality
 * - Character count display
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Copy, Check, ChevronDown, Loader2 } from 'lucide-react';
import { transcribeVideo } from '../services/aiApi';

const TranscriptionPanel = ({ fileId, onTranscriptionComplete }) => {
    // State Management
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [transcription, setTranscription] = useState(null);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);

    /**
     * TASK: Handle transcription request
     * Calls API and updates state based on result
     */
    const handleTranscribe = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await transcribeVideo(fileId);
            setTranscription(result.transcription);
            setIsExpanded(true);  // Auto-expand on success
            
            // Notify parent component (for sharing with SummaryPanel)
            if (onTranscriptionComplete) {
                onTranscriptionComplete(result.transcription);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * TASK: Copy transcription to clipboard
     */
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(transcription);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);  // Reset after 2s
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    return (
        <div className="glass p-6 rounded-2xl">
            {/* Panel Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between text-left"
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Mic className="text-primary" size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Transcription</h3>
                        <p className="text-sm text-gray-500">
                            {transcription ? 'View full text' : 'Convert speech to text'}
                        </p>
                    </div>
                </div>
                <ChevronDown 
                    className={`text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    size={24}
                />
            </button>

            {/* Collapsible Content */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                    >
                        <div className="pt-6 space-y-4">
                            {/* Idle State: Show Start Button */}
                            {!transcription && !isLoading && !error && (
                                <button
                                    onClick={handleTranscribe}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover transition-colors"
                                >
                                    <Mic size={20} />
                                    Start Transcription
                                </button>
                            )}

                            {/* Loading State */}
                            {isLoading && (
                                <div className="text-center py-8">
                                    <Loader2 className="animate-spin mx-auto text-primary mb-4" size={40} />
                                    <p className="text-gray-600 font-medium">Transcribing audio...</p>
                                    <p className="text-sm text-gray-400 mt-2">
                                        This may take 10-30 seconds depending on video length
                                    </p>
                                </div>
                            )}

                            {/* Error State */}
                            {error && (
                                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                                    <p className="text-red-600 font-medium">⚠️ {error}</p>
                                    <button
                                        onClick={handleTranscribe}
                                        className="mt-3 text-sm text-red-700 underline hover:no-underline"
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}

                            {/* Success State: Show Transcription */}
                            {transcription && !isLoading && (
                                <div className="space-y-3">
                                    {/* Transcription Text */}
                                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 max-h-64 overflow-y-auto">
                                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                                            {transcription}
                                        </p>
                                    </div>

                                    {/* Actions Bar */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-500">
                                            {transcription.length.toLocaleString()} characters
                                        </span>
                                        <button
                                            onClick={handleCopy}
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                                        >
                                            {copied ? (
                                                <>
                                                    <Check size={16} className="text-green-600" />
                                                    Copied!
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={16} />
                                                    Copy to Clipboard
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TranscriptionPanel;
