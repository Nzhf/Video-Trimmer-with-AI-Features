# AI Features Setup Guide

## 🔑 Step 1: Get Your Groq API Key

1. Visit [https://console.groq.com](https://console.groq.com)
2. Sign in or create a free account
3. Navigate to **API Keys** section
4. Click **Create API Key**
5. Copy the generated key (starts with `gsk_...`)

## 📝 Step 2: Configure Environment Variables

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Create a `.env` file (if it doesn't exist):
   ```bash
   copy .env.example .env
   ```
   *On Mac/Linux, use `cp .env.example .env` instead*

3. Open `.env` and add your Groq API key:
   ```
   GROQ_API_KEY=gsk_your_actual_api_key_here
   PORT=3000
   NODE_ENV=development
   ```

4. **Important**: Never commit `.env` to version control! It's already in `.gitignore`.

## ✅ Step 3: Verify Installation

1. Start the backend server:
   ```bash
   npm run dev
   ```

2. Check the console for any errors

3. The server should start on `http://localhost:3000`

## 🎯 Step 4: Test the AI Features

1. Upload a video (preferably < 5 minutes for fast testing)
2. Click **Transcription** panel → **Start Transcription**
   - Wait 10-30 seconds
   - Full transcription should appear
3. Select summary format (**Bullet Points** or **Paragraph**)
4. Click **AI Summary** panel → **Generate Summary**
   - Wait 5-10 seconds
   - Summary should appear

## 🐛 Troubleshooting

### Error: "GROQ_API_KEY is not defined"
- Make sure you created the `.env` file in the `server/` directory
- Check that the variable name is exactly `GROQ_API_KEY`
- Restart the server after creating `.env`

### Error: "Daily API limit reached"
- Groq free tier: 2,000 transcriptions/day, 14,400 LLM calls/day
- Wait 24 hours or upgrade to paid tier
- Check usage at [https://console.groq.com](https://console.groq.com)

### Error: "Video too large"
- Trim the video to under 30 minutes first
- Or compress the video before uploading

### Transcription takes too long
- Expected time: 10-30 seconds for most videos
- Very long videos (>30min) may timeout
- Try trimming the video first

## 📊 API Usage Limits

**Groq Free Tier:**
- **Transcription**: 2,000 requests/day (~33 hours of audio)
- **Summarization**: 14,400 requests/day
- **Rate Limit**: 30 requests/minute

**Tips to save quota:**
- Transcriptions are cached - clicking "Transcribe" again returns cached result
- Summaries are also cached per format
- Cache expires after 1 hour

## 🎨 UI Features

### Transcription Panel
- Collapsible with smooth animations
- Shows character count
- Copy to clipboard button
- Auto-expands on success

### Summary Panel
- Choose format BEFORE generation
- Switch between Bullet Points & Paragraph
- Auto-transcribes if needed
- Regenerate button for retries

## 🔐 Security Notes

- API key is stored server-side only (never exposed to frontend)
- `.env` file is git-ignored by default
- All API calls go through backend proxy
- Audio files are automatically deleted after transcription
