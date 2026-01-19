/**
 * App.jsx
 * Main Application Component.
 */

import React, { useState, useRef } from "react";
import VideoUploader from "./components/VideoUploader";
import VideoPlayer from "./components/VideoPlayer";
import TrimControls from "./components/TrimControls";
import ProcessingModal from "./components/ProcessingModal";
import DownloadButton from "./components/DownloadButton";
import AIFeatures from "./components/AIFeatures";  // AI Features Component
import { uploadVideo, trimVideo, downloadTrimmedVideo } from "./services/api";
import { motion, AnimatePresence } from "framer-motion";

function App() {
  const [step, setStep] = useState("upload");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [processedFile, setProcessedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef(null);

  const handleUpload = async (file) => {
    setError(null);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const previewUrl = URL.createObjectURL(file);
      const response = await uploadVideo(file, (progress) => {
        setUploadProgress(progress);
      });

      setUploadedFile({
        ...response,
        previewUrl,
        file,
      });

      setStep("trim");
    } catch (err) {
      console.error(err);
      setError(err.message || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleTrim = async (start, end) => {
    setError(null); // **NEW: Clear previous errors**
    setIsProcessing(true);
    
    try {
      const response = await trimVideo(uploadedFile.fileId, start, end);

      setProcessedFile({
        ...response,
        downloadFilename: response.processedFileId,
      });
      setStep("download");
    } catch (err) {
      console.error(err);
      setError(err.message || "Processing failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadVideo = async (filename, displayName) => {
    try {
      setError(null);
      console.log(`[Download] Starting download for: ${filename}`);

      const blob = await downloadTrimmedVideo(filename);

      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = displayName || filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Cleanup
      URL.revokeObjectURL(url);
      console.log(`[Download] ✓ Download completed`);
    } catch (err) {
      console.error("[Download] Error:", err);
      setError(err.message || "Download failed. Please try again.");
    }
  };

  const handleReset = () => {
    if (uploadedFile?.previewUrl) {
      URL.revokeObjectURL(uploadedFile.previewUrl);
    }
    setStep("upload");
    setUploadedFile(null);
    setProcessedFile(null);
    setError(null);
    setVideoDuration(0);
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const onLoadedMetadata = (e) => {
    setVideoDuration(e.target.duration);
  };

  const onTimeUpdate = (e) => {
    setCurrentTime(e.target.currentTime);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTrimChange = ([start, end]) => {
    if (videoRef.current && Math.abs(videoRef.current.currentTime - start) > 0.5) {
      videoRef.current.currentTime = start;
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16 max-w-5xl">
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary mb-4">
            VideoTrimmer
          </h1>
          <p className="text-lg text-gray-500">
            Trim your videos in seconds, right in your browser.
          </p>
        </header>

        {/* **NEW: Global Error Display** */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700"
          >
            <p className="font-medium">⚠️ {error}</p>
          </motion.div>
        )}

        <main>
          <AnimatePresence mode="wait">
            {step === "upload" && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5 }}
              >
                <VideoUploader
                  onUpload={handleUpload}
                  isUploading={isUploading}
                  uploadProgress={uploadProgress}
                  error={error}
                />
              </motion.div>
            )}

            {step === "trim" && uploadedFile && (
              <motion.div
                key="trim"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-8"
              >
                <div className="glass p-1 rounded-3xl shadow-2xl">
                  <VideoPlayer
                    ref={videoRef}
                    src={uploadedFile.previewUrl}
                    onLoadedMetadata={onLoadedMetadata}
                    onTimeUpdate={onTimeUpdate}
                  />
                </div>

                <TrimControls
                  duration={videoDuration}
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  onPlayPause={togglePlay}
                  onTrimChange={handleTrimChange}
                  onTrimSubmit={handleTrim}
                />

                {/* AI Features: Transcription & Summary */}
                <AIFeatures fileId={uploadedFile.fileId} />
              </motion.div>
            )}

            {step === "download" && processedFile && (
              <motion.div
                key="download"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <DownloadButton
                  filename={processedFile.downloadFilename}
                  onDownload={handleDownloadVideo}
                  onReset={handleReset}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <ProcessingModal isOpen={isProcessing} />
    </div>
  );
}

export default App;