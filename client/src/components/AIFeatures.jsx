/**
 * AIFeatures.jsx
 * 
 * PURPOSE: Container component for AI-powered features
 * 
 * This component manages the transcription and summary panels,
 * allowing them to share state (e.g., transcription text) to
 * avoid duplicate API calls.
 */

import React, { useState } from 'react';
import TranscriptionPanel from './TranscriptionPanel';
import SummaryPanel from './SummaryPanel';

const AIFeatures = ({ fileId }) => {
    // Shared state for transcription (passed to SummaryPanel)
    const [sharedTranscription, setSharedTranscription] = useState(null);

    return (
        <div className="space-y-4 mt-8">
            {/* Transcription Panel */}
            <TranscriptionPanel 
                fileId={fileId}
                onTranscriptionComplete={setSharedTranscription}
            />

            {/* Summary Panel */}
            <SummaryPanel 
                fileId={fileId}
                providedTranscription={sharedTranscription}
            />
        </div>
    );
};

export default AIFeatures;