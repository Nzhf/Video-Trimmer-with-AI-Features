/**
 * groqService.js
 * 
 * PURPOSE: Interface with Groq AI API for transcription and summarization
 * 
 * This service provides two main capabilities:
 * 1. Speech-to-text transcription using Whisper (all languages)
 * 2. Text summarization using Llama models (bullet or paragraph format)
 */

const Groq = require('groq-sdk');
const fs = require('fs');

// Initialize Groq client
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

/**
 * Transcribe audio to text using Whisper
 * 
 * @param {string} audioPath - Absolute path to audio file
 * @returns {Promise<string>} - Resolves with transcription text
 * 
 * Uses whisper-large-v3 for multi-language support
 */
const transcribeAudio = async (audioPath) => {
    try {
        console.log(`[Groq Service] Starting transcription: ${audioPath}`);

        const transcription = await groq.audio.transcriptions.create({
            file: fs.createReadStream(audioPath),
            model: 'whisper-large-v3-turbo',
            response_format: 'json',
            temperature: 0.0  // Deterministic output
        });

        console.log(`[Groq Service] Transcription complete (${transcription.text.length} chars)`);

        const rawText = transcription.text;
        if (!rawText || rawText.trim().length === 0) {
            return rawText;
        }

        // Apply language policy: Keep English and Malay as-is. Translate all other languages to English.
        const langCheckCompletion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: `You are a language processing assistant. 
Check the language of the provided text.
- If the text is in English or Malay (Bahasa Melayu), output the text EXACTLY as provided without changing anything.
- If the text is in any OTHER language (e.g. Mandarin, Spanish, French, Japanese, Tamil, etc.), translate the entire text into clear English.
Return ONLY the final text without explanations or extra markers.`
                },
                {
                    role: 'user',
                    content: rawText
                }
            ],
            temperature: 0.1,
            max_tokens: 2000
        });

        const processedText = langCheckCompletion.choices[0].message.content.trim();
        return processedText || rawText;

    } catch (error) {
        console.error('[Groq Service] Transcription error:', error.message);
        throw new Error(`Transcription failed: ${error.message}`);
    }
};

/**
 * Generate AI summary from transcription
 * 
 * @param {string} transcriptionText - Full transcription text
 * @param {string} format - Summary format: 'bullets' or 'paragraph'
 * @returns {Promise<string>} - Resolves with formatted summary
 * 
 * Uses llama-3.3-70b-versatile for high-quality summaries
 */
const generateSummary = async (transcriptionText, format = 'bullets') => {
    try {
        console.log(`[Groq Service] Generating ${format} summary (${transcriptionText.length} chars input)`);

        // Construct prompt based on format choice
        const prompt = buildSummaryPrompt(transcriptionText, format);

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: `You are a professional video summarization assistant. Create clear, concise summaries that capture the main points and key takeaways.
                    
LANGUAGE RULE:
- If the transcription is in Malay (Bahasa Melayu), write the summary in Malay.
- If the transcription is in English or any other language, write the summary in English.`
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.3,
            max_tokens: 500
        });

        const summary = completion.choices[0].message.content;
        console.log(`[Groq Service] Summary complete (${summary.length} chars)`);

        return summary;

    } catch (error) {
        console.error('[Groq Service] Summary error:', error.message);
        throw new Error(`Summary generation failed: ${error.message}`);
    }
};

/**
 * Build summary prompt based on format preference
 * 
 * @param {string} text - Transcription text
 * @param {string} format - 'bullets' or 'paragraph'
 * @returns {string} - Formatted prompt
 */
const buildSummaryPrompt = (text, format) => {
    const baseInstruction = `Summarize the following video transcription, focusing on:
- Main topics and themes
- Key takeaways and conclusions
- Important details, data, or quotes

Transcription:
${text}

---`;

    if (format === 'bullets') {
        return `${baseInstruction}

Create a bullet-point summary with 3-5 concise points. Format as:
• [First main point]
• [Second main point]
• [Third main point]
(etc.)`;
    } else {
        return `${baseInstruction}

Create a flowing paragraph summary (3-5 sentences) that captures the essence of the video.`;
    }
};

module.exports = {
    transcribeAudio,
    generateSummary
};
