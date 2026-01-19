# VideoTrimmer - AI Copilot Instructions

## Project Overview

**VideoTrimmer** is a full-stack web application (React + Express) that allows users to upload videos, trim them using FFmpeg, and download the processed files. It follows a three-step workflow: **Upload → Trim → Download**.

## Architecture & Data Flow

### Key Components

- **Frontend** (`client/`): React + Vite with Tailwind CSS, Framer Motion animations
- **Backend** (`server/`): Express.js with FFmpeg integration
- **State Management**: React hooks (useState, useRef, useEffect)

### Critical User Flow

```
VideoUploader (file input)
    ↓ [handleUpload]
Server: POST /api/video/upload → fileId + metadata
    ↓ [setStep('trim')]
TrimControls (nouislider range selector)
    ↓ [handleTrim with start/end times]
Server: POST /api/video/trim → processedFileId
    ↓ [setStep('download')]
DownloadButton → API: GET /api/video/download/{filename} → Blob → Browser download
```

### File Organization

```
client/src/
  ├─ App.jsx (state orchestration: upload → trim → download steps)
  ├─ components/ (VideoUploader, VideoPlayer, TrimControls, DownloadButton, ProcessingModal)
  ├─ services/api.js (axios instance with uploadVideo, trimVideo, downloadTrimmedVideo)
  └─ utils/formatTime.js (time formatting for MM:SS or HH:MM:SS)

server/
  ├─ server.js (Express setup, CORS, static file serving from /uploads)
  ├─ routes/video.routes.js (POST /upload, POST /trim, GET /download/:fileId)
  ├─ middleware/upload.middleware.js (multer config: 500MB max, video/* types)
  └─ utils/ffmpegHelper.js (getVideoMetadata, trimVideo FFmpeg calls)
```

## Critical Patterns & Developer Workflows

### 1. Download/Download Handling (Most Common Issue)

**Pattern**: Blob download via axios API method, NOT direct href

- ✅ DO: Use `downloadTrimmedVideo(filename)` to get blob, then trigger browser download
- ❌ DON'T: Use `<a href={url} download>` for API responses (bypasses error handling)

**Example**:

```javascript
// Correct - in App.jsx
const handleDownloadVideo = async (filename, displayName) => {
  const blob = await downloadTrimmedVideo(filename);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = displayName;
  link.click();
  URL.revokeObjectURL(url);
};
```

### 2. State Synchronization Between Parent & Children

**Pattern**: Pass state + callbacks down; children call handlers to update App.jsx state

- **Don't** use local state in VideoPlayer/TrimControls for playback timing
- **Do** sync via parent's `videoRef.current` and callback handlers like `onTimeUpdate`

**Key Props Flow**:

- `App.jsx` → TrimControls: `duration`, `currentTime`, `isPlaying`, callbacks
- TrimControls uses **nouislider refs** to manage local range state independently

### 3. FFmpeg Integration (Server-Side)

**Workflow**:

1. Upload stores file in `server/uploads/{uuid}.{ext}`
2. Trim reads original → uses FFmpeg → writes output to `server/uploads/trimmed-{uuid}.{ext}`
3. Download serves static files via Express `/uploads` middleware

**Common Pitfalls**:

- ❌ FFmpeg process errors aren't visible → Check `ffmpegHelper.js` error handling
- ❌ File lock issues on Windows → Download endpoint includes 20-retry polling (250ms delay)
- ✅ Always verify files exist in `server/uploads/` before debugging download issues

### 4. Form & Input Handling in TrimControls

**Pattern**: Dual-source state (slider + manual time inputs)

- Slider updates via nouislider `on('update', ...)` events
- Manual inputs use `parseTimeToSeconds()` for validation
- `isDragging` ref prevents feedback loops when syncing slider from input

**Time Format**: `HH:MM:SS` or `MM:SS` (formatTime utility handles conversion)

### 5. Error Propagation

**Pattern**: Errors bubble up from API → caught in handlers → displayed via `<error>` state

- API methods throw `error.response?.data || error.message`
- Handlers catch and set `setError(msg)`
- UI shows error in VideoUploader or as toast (currently not implemented for trim/download)

### 6. Memory Management

**Cleanup Patterns**:

- **Blob URLs**: Always `URL.revokeObjectURL(url)` after download
- **Video preview**: `URL.revokeObjectURL(uploadedFile.previewUrl)` in `handleReset()`
- **Refs**: nouislider cleanup in useEffect return function

## Common Tasks & Solutions

### Add a new video format support

1. Update `VideoUploader.jsx`: add `.ext` to `accept` object
2. Update `upload.middleware.js`: multer `accept` array
3. Test FFmpeg compatibility in `ffmpegHelper.js`

### Fix "File not found" download error

1. Check server logs for `[Download Request]` message showing requested filename
2. Verify file exists in `server/uploads/` directory
3. Confirm trim operation succeeded (check server console for FFmpeg logs)
4. Check `video.routes.js` POST `/trim` endpoint response

### Modify video playback behavior

- **Player component**: `VideoPlayer.jsx` (ref-based, no built-in controls)
- **Playback state**: Managed in `App.jsx`, synced via `onTimeUpdate` callback
- **Player is controlled by parent**: TrimControls calls `onPlayPause`, not VideoPlayer

### Styling & Animation

- **Tailwind v4**: Custom theme in `index.css` using `@theme` block (primary/secondary colors)
- **Glassmorphism**: `.glass` utility class (backdrop-blur + transparent background)
- **Animations**: Framer Motion `motion.div` with `initial/animate/exit` variants
- **Don't mix**: Standard Tailwind + custom CSS in `index.css` for slider (`video-slider-container`)

## Environment & Setup

### Dev Servers

```bash
# Terminal 1: Server (port 3000)
cd server && npm run dev

# Terminal 2: Client (port 5173/5174)
cd client && npm run dev
```

### Build

```bash
cd client && npm run build  # Creates dist/
```

### Key Dependencies

- **Client**: axios, framer-motion, nouislider, react-dropzone, tailwindcss
- **Server**: express, cors, multer, fluent-ffmpeg, uuid
- **Both**: React 19, Node.js 18+

### Hardcoded Assumptions

- Server port: `3000` (in `api.js` baseURL)
- Client port: `5173/5174` (Vite dev)
- Upload max size: `500MB` (VideoUploader.jsx, upload.middleware.js)
- Uploads directory: `server/uploads/` (created on server startup)

## Known Limitations & TODOs

- No persistent database (all files temp, deleted between restarts)
- No authentication/authorization
- No request timeout handling for long-running trims
- No progress updates during FFmpeg processing (just loading spinner)
- Download component doesn't show file size or estimated wait time
- CORS allows all origins (dev-only, not production-ready)

## Testing Tips

1. **Upload**: Test with MP4 file <100MB for fast FFmpeg processing
2. **Trim**: Trim 5-10 seconds from middle of video to verify timestamps work
3. **Download**: Monitor server console for `[Download Request]` logs to verify file existence
4. **Multiple uploads**: Clear `server/uploads/` before testing to avoid confusion

## References

- [Express.js Docs](https://expressjs.com/)
- [React Hooks](https://react.dev/reference/react)
- [Framer Motion](https://www.framer.com/motion/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [nouislider](https://refreshless.com/nouislider/)
