/**
 * TrimControls.jsx
 * UI for selecting the start and end time of the video.
 * Uses nouislider for the double-handle slider.
 */

import React, { useEffect, useState, useRef } from 'react';
import noUiSlider from 'nouislider';
import "nouislider/dist/nouislider.css";
import { Play, Pause, Scissors } from 'lucide-react';
import { formatTime } from '../utils/formatTime';

const TrimControls = ({ 
  duration, 
  currentTime, 
  isPlaying, 
  onPlayPause, 
  onTrimChange, 
  onTrimSubmit 
}) => {
  const [range, setRange] = useState([0, 100]);
  const [startTimeInput, setStartTimeInput] = useState("00:00");
  const [endTimeInput, setEndTimeInput] = useState("00:00");
  
  const sliderContainerRef = useRef(null);
  const sliderInstance = useRef(null);
  const isDragging = useRef(false);

  // Initialize Slider
  useEffect(() => {
    if (duration > 0 && sliderContainerRef.current) {
        // Destroy existing if any
        if (sliderInstance.current) {
            sliderInstance.current.destroy();
        }

        // Create new slider
        sliderInstance.current = noUiSlider.create(sliderContainerRef.current, {
            start: [0, duration],
            connect: true,
            range: {
                'min': 0,
                'max': duration
            },
            step: 0.1,
            margin: 1,
            tooltips: [false, false]
        });

        // Event Binding
        sliderInstance.current.on('start', () => {
            isDragging.current = true;
        });

        sliderInstance.current.on('end', () => {
            isDragging.current = false;
        });

        sliderInstance.current.on('update', (values, handle) => {
            const start = Number(values[0]);
            const end = Number(values[1]);
            
            // Log for debugging
            // console.log('Slider Update:', start, end, 'Dragging:', isDragging.current);

            // Update local state and inputs
            setRange([start, end]);
            setStartTimeInput(formatTime(start));
            setEndTimeInput(formatTime(end));
            onTrimChange([start, end]);
        });

        // Initial State Sync
        setRange([0, duration]);
        setStartTimeInput(formatTime(0));
        setEndTimeInput(formatTime(duration));
    }

    // Cleanup
    return () => {
        if (sliderInstance.current) {
            sliderInstance.current.destroy();
            sliderInstance.current = null;
        }
    };
  }, [duration]);

  // Sync Slider from External State (Inputs)
  // Only update if NOT dragging to avoid feedback loop
  useEffect(() => {
    if (sliderInstance.current && !isDragging.current) {
        // Check if values actually differ to avoid unnecessary updates
        const currentValues = sliderInstance.current.get().map(Number);
        if (Math.abs(currentValues[0] - range[0]) > 0.1 || Math.abs(currentValues[1] - range[1]) > 0.1) {
            sliderInstance.current.set(range);
        }
    }
  }, [range]);


  // Handle manual input change
  const handleInputChange = (type, value) => {
    if (type === 'start') setStartTimeInput(value);
    else setEndTimeInput(value);
  };

  // Parse time
  const parseTimeToSeconds = (timeStr) => {
    const parts = timeStr.split(':').map(Number);
    if (parts.some(isNaN)) return null;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return null;
  };

  // Commit manual input
  const handleInputCommit = () => {
    let start = parseTimeToSeconds(startTimeInput);
    let end = parseTimeToSeconds(endTimeInput);

    if (start === null) start = range[0];
    if (end === null) end = range[1];

    if (start < 0) start = 0;
    if (end > duration) end = duration;
    if (start >= end) start = end - 1 >= 0 ? end - 1 : 0;

    // Direct state update - the useEffect above will sync the slider
    setRange([start, end]);
    setStartTimeInput(formatTime(start));
    setEndTimeInput(formatTime(end));
    onTrimChange([start, end]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleInputCommit();
  };

  return (
    <div className="w-full space-y-8">
      
      {/* Timeline Slider */}
      <div className="px-6 py-4 relative video-slider-container">
        {duration > 0 && <div ref={sliderContainerRef} id="video-slider"></div>}
      </div>

      {/* Control Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center glass p-6 rounded-2xl">
        
        {/* Time Inputs */}
        <div className="flex justify-center md:justify-start gap-3 text-sm items-end">
           <div className="flex flex-col">
             <label className="text-xs text-gray-500 mb-1 font-medium ml-1">Start</label>
             <input 
                type="text" 
                value={startTimeInput}
                onChange={(e) => handleInputChange('start', e.target.value)}
                onBlur={handleInputCommit}
                onKeyDown={handleKeyDown}
                className="w-24 bg-gray-50 border border-gray-200 text-gray-700 text-center px-3 py-2 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all font-mono"
             />
           </div>
           <div className="pb-3 text-gray-400 font-bold">-</div>
           <div className="flex flex-col">
             <label className="text-xs text-gray-500 mb-1 font-medium ml-1">End</label>
             <input 
                type="text" 
                value={endTimeInput}
                onChange={(e) => handleInputChange('end', e.target.value)}
                onBlur={handleInputCommit}
                onKeyDown={handleKeyDown}
                className="w-24 bg-gray-50 border border-gray-200 text-gray-700 text-center px-3 py-2 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all font-mono"
             />
           </div>
        </div>

        {/* Playback Controls */}
        <div className="flex justify-center">
          <button
            onClick={onPlayPause}
            className="w-16 h-16 flex items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-800 hover:scale-105 transition-all shadow-xl shadow-slate-900/20"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause fill="currentColor" size={28} /> : <Play fill="currentColor" className="ml-1" size={28} />}
          </button>
        </div>

        {/* Action Button */}
        <div className="flex justify-center md:justify-end flex-col items-center md:items-end gap-2">
          <button
             onClick={() => onTrimSubmit(range[0], range[1])}
             className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-primary to-primary-hover text-white font-bold rounded-xl shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:translate-y-[-2px] active:translate-y-0 transition-all text-lg"
          >
            <Scissors size={20} />
            <span>Trim Video</span>
          </button>
          <div className="text-xs text-gray-400 font-medium">
            Duration: <span className="text-secondary-hover">{formatTime(Math.max(0, range[1] - range[0]))}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrimControls;