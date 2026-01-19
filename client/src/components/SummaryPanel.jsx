/**
 * SummaryPanel.jsx
 * 
 * PURPOSE: Display AI-generated summary with format selection
 * 
 * Features:
 * - User can choose summary format (bullets or paragraph) BEFORE generation
 * - Auto-fetches transcription if needed
 * - Collapsible panel with smooth animations
 * - Loading states and error handling
 * - Regenerate button to try different formats
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ChevronDown, Loader2, RefreshCw } from 'lucide-react';
import { summarizeVideo, transcribeVideo } from '../services/aiApi';

const SummaryPanel = ({ fileId, providedTranscription = null }) => {
    // State Management
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [summary, setSummary] = useState(null);
    const [selectedFormat, setSelectedFormat] = useState('bullets');
    const [currentFormat, setCurrentFormat] = useState(null);
    const [error, setError] = useState(null);
    const [transcription, setTranscription] = useState(providedTranscription);

    /**
     * TASK: Handle summary generation
     * Ensures transcription exists before summarizing
     */
    const handleGenerateSummary = async () => {
        setIsLoading(true);
        setError(null);

        try {
            let transcriptionText = transcription;

            // If no transcription available, auto-transcribe first
            if (!transcriptionText) {
                console.log('[Summary] No transcription found, auto-transcribing...');
                const transcribeResult = await transcribeVideo(fileId);
                transcriptionText = transcribeResult.transcription;
                setTranscription(transcriptionText);
            }

            // Generate summary with selected format
            const result = await summarizeVideo(fileId, selectedFormat, transcriptionText);
            setSummary(result.summary);
            setCurrentFormat(result.format);
            setIsExpanded(true);  // Auto-expand on success

        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * TASK: Handle format change
     * Regenerates summary if already generated
     */
    const handleFormatChange = async (newFormat) => {
        setSelectedFormat(newFormat);

        // If summary already exists, regenerate with new format
        if (summary && !isLoading) {
            setIsLoading(true);
            setError(null);

            try {
                const result = await summarizeVideo(fileId, newFormat, transcription);
                setSummary(result.summary);
                setCurrentFormat(result.format);
            } catch (err) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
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
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                        <Sparkles className="text-secondary" size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">AI Summary</h3>
                        <p className="text-sm text-gray-500">
                            {summary ? `${currentFormat === 'bullets' ? 'Bullet points' : 'Paragraph'} format` : 'Generate video summary'}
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
                            {/* Format Selection (visible before and after generation) */}
                            {!isLoading && (
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">
                                        Summary Format:
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => handleFormatChange('bullets')}
                                            disabled={isLoading}
                                            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                                                selectedFormat === 'bullets'
                                                    ? 'bg-secondary text-white shadow-lg shadow-secondary/30'
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                        >
                                            • Bullet Points
                                        </button>
                                        <button
                                            onClick={() => handleFormatChange('paragraph')}
                                            disabled={isLoading}
                                            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                                                selectedFormat === 'paragraph'
                                                    ? 'bg-secondary text-white shadow-lg shadow-secondary/30'
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                        >
                                            ¶ Paragraph
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Idle State: Show Generate Button */}
                            {!summary && !isLoading && !error && (
                                <button
                                    onClick={handleGenerateSummary}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-white font-semibold rounded-xl hover:bg-secondary-hover transition-colors"
                                >
                                    <Sparkles size={20} />
                                    Generate Summary
                                </button>
                            )}

                            {/* Loading State */}
                            {isLoading && (
                                <div className="text-center py-8">
                                    <Loader2 className="animate-spin mx-auto text-secondary mb-4" size={40} />
                                    <p className="text-gray-600 font-medium">
                                        {!transcription ? 'Transcribing & summarizing...' : 'Generating AI summary...'}
                                    </p>
                                    <p className="text-sm text-gray-400 mt-2">
                                        {!transcription ? 'This may take 20-45 seconds' : 'This may take 5-10 seconds'}
                                    </p>
                                </div>
                            )}

                            {/* Error State */}
                            {error && (
                                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                                    <p className="text-red-600 font-medium">⚠️ {error}</p>
                                    <button
                                        onClick={handleGenerateSummary}
                                        className="mt-3 text-sm text-red-700 underline hover:no-underline"
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}

                            {/* Success State: Show Summary */}
                            {summary && !isLoading && (
                                <div className="space-y-3">
                                    {/* Summary Content */}
                                    <div className="bg-gradient-to-r from-secondary/5 to-primary/5 border border-secondary/20 rounded-xl p-6">
                                        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap">
                                            {summary}
                                        </div>
                                    </div>

                                    {/* Regenerate Button */}
                                    <button
                                        onClick={handleGenerateSummary}
                                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        <RefreshCw size={16} />
                                        Regenerate
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SummaryPanel;
