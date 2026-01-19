/**
 * DownloadButton.jsx
 * Component to download the processed video and restart the flow.
 */

import React from "react";
import { Download, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

const DownloadButton = ({ filename, onDownload, onReset }) => {
  const handleDownloadClick = () => {
    if (filename && onDownload) {
      onDownload(filename, "trimmed-video.mp4");
    }
  };

  return (
    <div className="text-center space-y-8">
      <div className="p-6 bg-green-50 rounded-3xl border border-green-100 inline-block mb-4">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-500/30">
          <Download className="text-white" size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Video Ready!</h2>
        <p className="text-gray-600 mt-2">
          Your trimmed video has been processed successfully.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <motion.button
          onClick={handleDownloadClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-white text-lg font-semibold rounded-2xl shadow-xl shadow-primary/30 hover:bg-primary-hover transition-colors"
        >
          <Download size={24} />
          Download Video
        </motion.button>

        <motion.button
          onClick={onReset}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-gray-700 text-lg font-semibold rounded-2xl border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={24} />
          Trim Another
        </motion.button>
      </div>
    </div>
  );
};

export default DownloadButton;
