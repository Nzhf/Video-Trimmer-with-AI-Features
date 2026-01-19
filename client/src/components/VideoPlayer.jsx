/**
 * VideoPlayer.jsx
 * Wrapper around HTML5 video element with forwarded ref.
 * Allows parent to control playback.
 */

import React, { forwardRef } from 'react';

const VideoPlayer = forwardRef(({ src, onLoadedMetadata, onTimeUpdate }, ref) => {
  return (
    <div className="relative w-full rounded-2xl overflow-hidden bg-black shadow-2xl ring-1 ring-white/10 aspect-video group flex justify-center items-center">
      {/* Blurred Background for Ambiance (Vertical Videos) */}
      <div 
        className="absolute inset-0 opacity-30 blur-2xl transform scale-110"
        style={{ 
            backgroundImage: `url(${src})`, 
            backgroundSize: 'cover', 
            backgroundPosition: 'center' 
        }} 
      />
      
      <video
        ref={ref}
        src={src}
        className="relative z-10 w-full h-full object-contain max-h-full"
        controls={false} // Custom controls or just click to play handled by parent usually, but here we can stick to native or controlled via parent
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={onTimeUpdate}
        playsInline
      />
      {/* Overlay gradient for aesthetics */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20" />
    </div>
  );
});

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
