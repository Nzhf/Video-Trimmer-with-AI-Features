/**
 * ProcessingModal.jsx
 * Full-screen overlay showing processing status.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const ProcessingModal = ({ isOpen }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
           initial={{ opacity: 0 }}
           animate={{ opacity: 1 }}
           exit={{ opacity: 0 }}
           className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center"
          >
            <div className="mb-6 flex justify-center text-primary">
              <Loader2 size={48} className="animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Trimming Video</h2>
            <p className="text-gray-500">
              Please wait while we process your video. This may take a few moments depending on the file size.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ProcessingModal;
