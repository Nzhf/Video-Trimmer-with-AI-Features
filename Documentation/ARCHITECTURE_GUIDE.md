# VideoTrimmer - Download Flow Architecture

## Visual Data Flow

### Request/Response Cycle

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                               │
│                                                                      │
│  1. User clicks "Download Video" button in DownloadButton.jsx       │
│                         ↓                                            │
│  2. Triggers handleDownloadClick()                                  │
│     → Calls onDownload(filename, displayName)                       │
│                         ↓                                            │
│  3. App.jsx::handleDownloadVideo() executes                         │
│     → Calls downloadTrimmedVideo(filename)                          │
│                         ↓                                            │
│  4. services/api.js::downloadTrimmedVideo()                         │
│     → axios.get('/api/video/download/{filename}')                   │
│     → responseType: 'blob' ← Critical for binary handling            │
│                         ↓                                            │
│  [NETWORK REQUEST]       ↓                                            │
└─────────────────────────────────────────────────────────────────────┘
                          ↓
        ┌─────────────────────────────────────────┐
        │     EXPRESS SERVER (port 3000)          │
        │                                          │
        │  GET /api/video/download/:fileId        │
        │                                          │
        │  1. Log request with file info          │
        │     [Download Request] fileId: X        │
        │                                          │
        │  2. Check if file exists                │
        │     fs.existsSync(filePath)             │
        │                 ↓                        │
        │     ┌─────────────────────────┐         │
        │     │ File exists?            │         │
        │     ├─────────────┬───────────┤         │
        │     │    YES      │    NO     │         │
        │     ├─────────────┼───────────┤         │
        │     │ 3a. Wait    │ 3b. Send  │         │
        │     │ for lock    │ 404 error │         │
        │     │             │           │         │
        │     │ 4a. Send    │ Return:   │         │
        │     │ file blob   │ {message: │         │
        │     │ w/ headers  │  "Not     │         │
        │     │             │  Found"}  │         │
        │     └─────────────┴───────────┘         │
        │                                          │
        └─────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                       USER BROWSER                                  │
│                                                                      │
│  5. Axios receives blob response (or error)                         │
│                         ↓                                            │
│  6. handleDownloadVideo() catches response/error                    │
│                         ↓                                            │
│     If SUCCESS:                                                      │
│     ├─ Create blob URL: URL.createObjectURL(blob)                   │
│     ├─ Create <a> element                                           │
│     ├─ Set href to blob URL                                         │
│     ├─ Set download attribute                                       │
│     ├─ Trigger click() → Browser download dialog                    │
│     └─ Clean up: URL.revokeObjectURL(url)                           │
│                                                                      │
│     If ERROR:                                                        │
│     ├─ Catch error from axios                                       │
│     ├─ Display error message to user                                │
│     └─ Log error to console                                         │
│                                                                      │
│  7. Browser native download starts                                  │
│     File saves to ~/Downloads/{displayName}                         │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## State Flow

### App.jsx State Management

```
┌─────────────────────────────────────────────┐
│ STEP 1: UPLOAD                               │
│ setStep('upload')                            │
│                                              │
│ State:                                       │
│  - uploadedFile = null                       │
│  - processedFile = null                      │
│  - step = 'upload'                           │
└────────────────┬────────────────────────────┘
                 │ handleUpload(file)
                 ↓
┌─────────────────────────────────────────────┐
│ POST /api/video/upload                       │
│ Returns: { fileId, metadata }                │
│                                              │
│ setUploadedFile({                            │
│   fileId,                                    │
│   metadata,                                  │
│   previewUrl (blob URL)                      │
│ })                                           │
│ setStep('trim')                              │
└────────────────┬────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────┐
│ STEP 2: TRIM                                 │
│ setStep('trim')                              │
│                                              │
│ State:                                       │
│  - uploadedFile = { fileId, ... }            │
│  - videoDuration (from onLoadedMetadata)     │
│  - currentTime (from onTimeUpdate)           │
│  - isPlaying (toggle)                        │
└────────────────┬────────────────────────────┘
                 │ handleTrim(start, end)
                 ↓
┌─────────────────────────────────────────────┐
│ POST /api/video/trim                         │
│ Returns: { processedFileId, downloadUrl }    │
│                                              │
│ setProcessedFile({                           │
│   processedFileId: 'trimmed-xyz.mp4',        │
│   downloadFilename: 'trimmed-xyz.mp4',       │ ← KEY: filename only
│   downloadUrl: '/api/video/download/...'     │
│ })                                           │
│ setStep('download')                          │
└────────────────┬────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────┐
│ STEP 3: DOWNLOAD                             │
│ setStep('download')                          │
│                                              │
│ State:                                       │
│  - processedFile = {                         │
│      processedFileId: '...',                 │
│      downloadFilename: 'trimmed-xyz.mp4'     │
│    }                                         │
│                                              │
│ Props passed to DownloadButton:              │
│  - filename (for API call)                   │
│  - onDownload (callback handler)             │
│  - onReset (cleanup)                         │
└────────────────┬────────────────────────────┘
                 │ User clicks Download button
                 │
                 ↓
        ┌────────────────────┐
        │ handleDownloadVideo│
        │ (filename,         │
        │  displayName)      │
        │                    │
        │ ↓                  │
        │ downloadTrimmedVideo
        │ (filename)         │
        │                    │
        │ ↓                  │
        │ axios.get(         │
        │  '/api/video/...')│
        │                    │
        │ ↓                  │
        │ Blob received      │
        │                    │
        │ ↓                  │
        │ Create blob URL    │
        │ Trigger download   │
        │ Clean up           │
        └────────────────────┘
```

---

## Component Props Flow

```
App.jsx
  ├── uploadedFile
  │   ├── fileId
  │   ├── metadata { duration, format, size }
  │   └── previewUrl (blob URL)
  │
  ├── processedFile  ← DownloadButton receives this
  │   ├── processedFileId
  │   ├── downloadFilename ← Passed to DownloadButton
  │   └── downloadUrl
  │
  ├── Handlers ↓
  │   ├── handleUpload(file)
  │   ├── handleTrim(start, end)
  │   ├── handleReset()
  │   └── handleDownloadVideo(filename, displayName) ← Passed to DownloadButton
  │
  ├── Player State
  │   ├── videoDuration
  │   ├── currentTime
  │   └── isPlaying
  │
  └── UI Refs
      └── videoRef (HTML5 video element)

        ↓ props passed down ↓

VideoPlayer
  └── Receives: src, onLoadedMetadata, onTimeUpdate callbacks

TrimControls
  └── Receives: duration, currentTime, isPlaying, onPlayPause, onTrimChange, onTrimSubmit

DownloadButton ← UPDATED
  ├── OLD: downloadUrl, onReset, fileName
  └── NEW: filename, onDownload, onReset
      ├── filename: string from processedFile.downloadFilename
      ├── onDownload: callback function from handleDownloadVideo
      └── onReset: cleanup function
```

---

## File System Structure

```
server/
  uploads/
    ├── {uuid}.mp4                    ← Original uploaded file
    ├── {uuid2}.mov                   ← Another upload
    └── trimmed-{uuid3}.mp4           ← Result of trim operation
                                         File name format:
                                         "trimmed-" + new UUID + original extension

  routes/
    video.routes.js
      ├── POST /upload     → saves file with original extension
      ├── POST /trim       → creates trimmed-{uuid}.{ext}
      └── GET /download/:fileId  ← Downloads file by exact filename
                                    Searches in uploads/ dir
                                    Returns 404 if file not found
```

---

## Error Handling Flow

```
User Action (Click Download)
       ↓
downloadTrimmedVideo(filename)
       ├─ Try:
       │   ├── axios.get('/api/video/download/{filename}')
       │   │   ├─ Server responds with blob → Return blob
       │   │   ├─ Server returns 404 → Catch block
       │   │   └─ Network error → Catch block
       │   └─
       └─ Catch: error.response?.data || error.message
              └─ Throw to caller
                       ↓
              handleDownloadVideo()
                       ├─ Try:
                       │   └── const blob = await downloadTrimmedVideo()
                       │       ├─ Create blob URL
                       │       ├─ Trigger download
                       │       └─ Cleanup
                       └─ Catch:
                           ├── Log error to console: [Download] Error
                           ├── Set state: setError(err.message)
                           └── Display to user in UI
```

---

## Logging Points

### Client-Side (`App.jsx`)

```javascript
console.log(`[Download] Starting download for file: ${filename}`);
console.log(`[Download] Download completed for: ${filename}`);
console.error("[Download] Error:", err);
```

### Server-Side (`video.routes.js`)

```javascript
console.log(
  `[Download Request] fileId: ${fileId}, fullPath: ${filePath}, exists: ${fs.existsSync(
    filePath
  )}`
);
console.log(`[Download] File access granted, sending: ${fileId}`);
console.error(`[Download] File not found at path: ${filePath}`);
console.error("[Download] File Lock Error:", err);
console.error("[Download] Download Error:", err);
```

**Reading Logs**:

1. **Server log shows `exists: false`** → File doesn't exist, trim failed
2. **Server log shows `exists: true`** → File exists, should download
3. **Client console shows `[Download] Starting`** → Download flow initiated
4. **Client console shows `Error`** → Download failed on client side

---

## Key Differences: Before vs After

### Before Fix

```javascript
// App.jsx - OLD
const downloadUrl = `http://localhost:3000${response.downloadUrl}`;

// DownloadButton.jsx - OLD
<a href={downloadUrl} download={fileName}>
```

**Problems**:

- Direct HTTP request, no error handling
- Hard URL construction prone to errors
- No logging on request
- Generic error messages

### After Fix

```javascript
// App.jsx - NEW
const handleDownloadVideo = async (filename, displayName) => {
  const blob = await downloadTrimmedVideo(filename);
  // Create blob URL and trigger download
  // Proper error handling
  // Console logging
};

// DownloadButton.jsx - NEW
<button onClick={handleDownloadClick}>
```

**Benefits**:

- Axios error handling with proper try/catch
- Blob downloaded correctly (responseType: 'blob')
- Detailed console logging
- User-friendly error messages
- Server logs file existence
