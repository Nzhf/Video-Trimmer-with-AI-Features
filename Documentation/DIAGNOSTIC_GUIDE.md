# VideoTrimmer - Diagnostic Guide

## Issue: "Download failed" with "File not found" error

### Root Cause Flowchart

```
User clicks "Download Video"
    ↓
Browser makes request to /api/video/download/{filename}
    ↓
Server checks if file exists at server/uploads/{filename}
    ↓
    [YES] → Wait for file lock → Send blob → Browser downloads ✅
    [NO]  → Return 404 error → Client shows "File not found" ❌
```

### Diagnostic Steps

#### Step 1: Check Server Logs

Open the terminal running the server and look for lines like:

```
[Download Request] fileId: trimmed-abc123.mp4, fullPath: C:\...\uploads\trimmed-abc123.mp4, exists: true
```

**What to look for**:

- ✅ `exists: true` - File exists, download should work
- ❌ `exists: false` - File doesn't exist on disk
- 🔍 Check if the filename matches what's in your `server/uploads/` directory

#### Step 2: Verify Upload Worked

Check server console during upload for:

```
File uploaded successfully
fileId: {uuid}.mp4
metadata: { duration: X, format: ..., size: ... }
```

If upload failed, check:

- Browser console for errors
- File exceeds 500MB limit
- Video format not in accepted list (MP4, MOV, AVI, WEBM, MKV)

#### Step 3: Verify Trim Succeeded

After clicking "Trim Video", check server console for:

```
Processing complete
processedFileId: trimmed-{uuid}.mp4
downloadUrl: /api/video/download/trimmed-{uuid}.mp4
```

**If you don't see this**, check for FFmpeg errors like:

```
Trim Error: ffmpeg not found
Trim Error: Input file not found
Trim Error: Invalid time specification
```

**Solution**: Ensure FFmpeg is installed and available in PATH

```powershell
# Windows
ffmpeg -version
ffprobe -version

# If not found, install via chocolatey or download from ffmpeg.org
choco install ffmpeg
```

#### Step 4: Check Files on Disk

```powershell
# See all files in uploads directory
ls server/uploads/ -Name

# Should show:
# - Original file: {uuid}.mp4
# - Trimmed file: trimmed-{uuid}.mp4
```

If trimmed file doesn't exist:

- ❌ FFmpeg processing failed
- ❌ File permissions issue
- ❌ Output path incorrect in `ffmpegHelper.js`

#### Step 5: Monitor Browser Network Tab

1. Open DevTools (F12)
2. Go to "Network" tab
3. Click "Download Video"
4. Look for request to `/api/video/download/trimmed-...`

**Examine the request**:

- **Status**: Should be 200 (success) or 404 (file not found)
- **Response Headers**: Look for `Content-Disposition: attachment`
- **Response Body**: Should be binary blob (if 200) or JSON error object (if 404)

#### Step 6: Test Download Directly

```powershell
# Assuming trim succeeded and file is: trimmed-abc123-def456.mp4
curl -o test-download.mp4 http://localhost:3000/api/video/download/trimmed-abc123-def456.mp4

# Should create test-download.mp4 file
# If you get JSON error, file doesn't exist on server
```

### Common Scenarios & Fixes

#### Scenario: "File not found" but I see the filename in the response

**Cause**: Filename mismatch or typo in response

**Fix**: Add logging to `App.jsx`:

```javascript
const handleTrim = async (start, end) => {
  const response = await trimVideo(uploadedFile.fileId, start, end);
  console.log("Trim response:", response); // ← Add this
  // Look at processedFileId value
};
```

#### Scenario: File exists in uploads/ but 404 error

**Cause**: File permissions or Windows file lock

**Fix**:

1. Close any other applications using the file
2. Check file permissions: `icacls server/uploads/{filename}`
3. Wait 5 seconds before downloading (server retries 20 times, 250ms each)

#### Scenario: No trimmed file ever created

**Cause**: FFmpeg failed during processing

**Fix**: Check `server/utils/ffmpegHelper.js` for error handling. Add logging:

```javascript
.then(() => {
  console.log('[FFmpeg] Trim succeeded:', outputPath);
})
.catch((err) => {
  console.error('[FFmpeg] Trim failed:', err.message);
});
```

#### Scenario: Upload succeeds but trim never finishes

**Cause**:

- FFmpeg hanging on processing
- Very large file
- Output disk space full

**Fix**:

1. Check disk space: `dir C:\` (Windows)
2. Increase timeout in `server/utils/ffmpegHelper.js`
3. Test with smaller file (< 10MB)

### Debug Checklist

- [ ] Server is running on port 3000: `curl http://localhost:3000`
- [ ] Client is running on port 5173/5174: Visit browser
- [ ] FFmpeg is installed: `ffmpeg -version` in PowerShell
- [ ] Upload succeeds and shows duration/metadata
- [ ] Server console shows trim processing message
- [ ] `server/uploads/` directory contains trimmed file
- [ ] Server logs show `[Download Request]` with `exists: true`
- [ ] Network tab shows 200 status for download request
- [ ] File actually downloads to browser

### Still Having Issues?

1. **Check file encoding**:

   ```powershell
   # Verify the trimmed MP4 is valid
   ffprobe server/uploads/trimmed-xyz.mp4
   ```

2. **Check client console** (F12 → Console tab):

   - Look for JavaScript errors
   - Look for `[Download]` log messages

3. **Enable verbose logging** in routes:

   ```javascript
   console.log("[Download] Headers:", res.getHeaders());
   console.log("[Download] File size:", fs.statSync(filePath).size);
   ```

4. **Test with curl from PowerShell**:
   ```powershell
   # Get the actual HTTP response
   curl -v http://localhost:3000/api/video/download/trimmed-xyz.mp4 -o test.mp4
   ```

### File Paths Reference

```
Windows paths:
  Client source: c:\Users\Nitro5\.gemini\antigravity\scratch\video-trimmer\client\src\
  Server source: c:\Users\Nitro5\.gemini\antigravity\scratch\video-trimmer\server\
  Upload dir:    c:\Users\Nitro5\.gemini\antigravity\scratch\video-trimmer\server\uploads\

Key files for download flow:
  - client/src/services/api.js (downloadTrimmedVideo method)
  - client/src/App.jsx (handleDownloadVideo handler)
  - server/routes/video.routes.js (GET /download/:fileId endpoint)
  - server/utils/ffmpegHelper.js (trimVideo FFmpeg implementation)
```

### Contact Information

If issue persists, provide these when asking for help:

1. Full server console output including [Download Request] line
2. Browser console errors (F12)
3. Contents of `server/uploads/` directory
4. Original file size and format
5. Trim parameters used (start time, end time)
