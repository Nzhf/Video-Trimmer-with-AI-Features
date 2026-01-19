/**
 * VideoUploader.jsx
 * Component for handling file uploads via drag-and-drop.
 * Uses react-dropzone.
 */

import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileVideo, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const VideoUploader = ({ onUpload, isUploading, uploadProgress, error }) => {
  
  // Callback when a file is dropped
  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles?.length > 0) {
      onUpload(acceptedFiles[0]);
    }
  }, [onUpload]);

  // Configure dropzone
  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi', '.webm', '.mkv']
    },
    maxFiles: 1,
    maxSize: 500 * 1024 * 1024, // 500MB
    multiple: false,
    disabled: isUploading
  });

  return (
    <div className="w-full max-w-2xl mx-auto">
      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        {...getRootProps()}
        className={`
          flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-3xl cursor-pointer transition-all duration-300
          ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50 hover:bg-gray-50'}
          ${isDragReject || error ? 'border-red-500 bg-red-50' : ''}
          ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
          bg-white shadow-sm
        `}
      >
        <input {...getInputProps()} />
        
        {/* State: Uploading */}
        {isUploading ? (
          <div className="w-full text-center">
            <div className="mb-4 relative w-16 h-16 mx-auto">
               <svg className="animate-spin h-16 w-16 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>
            <p className="text-lg font-medium text-gray-700">Uploading...</p>
            <p className="text-sm text-gray-500 mt-1">{uploadProgress}%</p>
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2.5 mt-4 overflow-hidden">
              <div 
                className="bg-primary h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        ) : (
          /* State: Idle / Error */
          <>
            <div className={`p-4 rounded-full mb-4 ${isDragReject || error ? 'bg-red-100 text-red-500' : 'bg-primary/10 text-primary'}`}>
              {error ? <AlertCircle size={32} /> : <Upload size={32} />}
            </div>
            
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              {isDragActive ? "Drop video here" : "Upload Video"}
            </h3>
            
            <p className="text-gray-500 text-center max-w-sm mb-6">
              {error ? (
                <span className="text-red-500">{error}</span>
              ) : (
                "Drag and drop your video file here, or click to browse. Supports MP4, MOV, MKV up to 500MB."
              )}
            </p>

            <button className="px-6 py-2.5 bg-primary text-white font-medium rounded-xl shadow-lg shadow-primary/30 hover:bg-primary-hover transition-colors">
              Select File
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default VideoUploader;
