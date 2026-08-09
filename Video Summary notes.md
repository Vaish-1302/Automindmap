What happens in your project when you click Generate, how the YouTube video becomes a summary, and how Select to Explain works.

1. When you paste the YouTube URL and click "Generate"
    Create New Summary
        ↓
Paste YouTube URL
        ↓
Generate
        ↓
AI-generated summary

server/newRoutes.ts
Code: app.post('/api/summaries', authMw, async (req, res) => {
    Means: When the frontend sends a POST request to /api/summaries, execute this code.


2. Complete flow of the Generate button
The flow is:
Frontend
   │
   │ YouTube URL
   ↓
POST /api/summaries
   │
   ↓
newRoutes.ts
   │
   ├── Check logged-in user
   │
   ├── Extract YouTube video ID
   │
   ├── Get video details + transcript
   │
   ├── Send transcript/details to Gemini
   │
   ├── Receive AI summary
   │
   ├── Save summary in MongoDB
   │
   └── Return summary to frontend
          │
          ↓
     Summary page

3. Step 1 — Frontend sends the YouTube URL
    When you click Generate, your frontend sends something like:
        {"videoUrl": "https://youtu.be/03Ovoq4ZzyM..."}
    To:
        POST /api/summaries
    The backend receives it here:
        app.post('/api/summaries', authMw, async (req: any, res) => {
    Then:
        const userId = (req.user._id as any).toString();
        const { videoUrl } = req.body;
    So:
        i. req.body contains the YouTube URL.
        ii. req.user contains the currently logged-in user.
        iii. userId identifies whose summary this is.

4. Step 2 — It checks whether the URL exists
    if (!videoUrl) {
        return res.status(400).json({ 
            message: "Video URL is required" 
        });
    }

    So if someone clicks Generate without entering a URL:
    No URL
 ↓
400 Bad Request
 ↓
"Video URL is required

5. Step 3 — It extracts the YouTube Video ID
    const videoId = extractVideoIdFromUrl(videoUrl);
    
    This function is in: server/youtube.ts

        export function extractVideoIdFromUrl(url: string): string | null {
        const regex = /(?:youtube.com/watch?v=|youtu.be/|youtube.com/embed/)([^&\n?#]+)/;
        const match = url.match(regex);
        return match ? match[1] : null;
        }

For example: https://www.youtube.com/watch?v=ABC123
becomes: ABC123
The Video ID is important because YouTube's APIs use that ID to retrieve information about the video.

6. Step 4 — It gets the YouTube video information

Then newRoutes.ts does: const videoDetails = await getVideoDetails(videoId);

This function is in: server/youtube.ts
This is where your application communicates with YouTube.
It gets information such as:
Video title
Channel name
Description
Duration
Published date
View count
Captions/transcript

Your code first checks: const apiKey = process.env.YOUTUBE_API_KEY;
If the YouTube API key exists, it calls: YouTube Data API
using: https://www.googleapis.com/youtube/v3/videos

7. The important part — how does your application get the actual content?

Your application does not send the entire YouTube video file to Gemini.

Instead, it tries to obtain the video metadata and captions/transcript.

Inside youtube.ts: captions = await getVideoCaptions(videoId, apiKey);

Then getVideoCaptions() gets the available caption tracks.

It looks for English captions:

let captionTrack = captionsData.items.find((track: any) =>
  track.snippet.language === 'en' ||
  track.snippet.language === 'en-US'
);

Your code expects the caption format as SRT: tfmt=srt

Then: return parseSRTToText(captionText);

The parseSRTToText() function removes things like:
    1
    00:00:01 --> 00:00:04
    Hello everyone...

and extracts the actual spoken text:
    Hello everyone...
    Today we are going to learn...

So essentially:
YouTube Video
     ↓
YouTube API
     ↓
Captions
     ↓
SRT subtitles
     ↓
parseSRTToText()
     ↓
Plain transcript

8. Step 5 — The transcript goes to Gemini

Now we reach the AI part.
In newRoutes.ts:
    const aiSummary = await summarizeYouTubeVideo(videoUrl);

This function is in: server/gemini.ts

Inside it: const videoId = extractVideoIdFromUrl(videoUrl);

Then again: const videoDetails = await getVideoDetails(videoId);
So gemini.ts obtains the video information and transcript.

Then it constructs a prompt:
    const prompt = `Create a clear, structured summary of this video based on the provided details.

    Video Title: ${videoDetails.title}
    Channel: ${videoDetails.channelTitle}
    Duration: ${videoDetails.duration}
    Published: ${videoDetails.publishedAt}

    Video Description:
    ${videoDetails.description}

    ${videoDetails.captions ? `Video Transcript:\n${videoDetails.captions}` : ...}

This is very important.

Gemini receives something conceptually like:
Create a clear, structured summary...

Video Title: Morning Routine...
Channel: ...
Duration: ...
Description: ...

Video Transcript:
Good morning everyone...
Today we're going to...
...
So Gemini has the transcript + metadata as context.

9. Which Gemini model generates the summary?

Your code says:

const response = await generateWithRetry({
  model: "gemini-2.5-flash",
  contents: prompt
}, 4);

So your application uses: Gemini 2.5 Flash
to generate the summary.

The API is initialized in gemini.ts:

const ai = new GoogleGenAI({
  apiKey: config.gemini.apiKey
});

And the API key comes from your .env:

GEMINI_API_KEY=...

So the flow is:
Your Backend
     ↓
Google Gemini API
     ↓
Gemini 2.5 Flash
     ↓
Generated summary
     ↓
Your Backend

10. Why does the summary have sections like Overview, Key Points, Details, Takeaways?

Because you specifically instructed Gemini to produce that structure.

Your prompt says:

Use simple section headers followed by content, like:

Overview:
Key points:
Details:
Takeaways:
Conclusion:

Therefore Gemini generates something like:

Overview:
...

Key points:
...

Details:
...

Takeaways:
...

Conclusion:
...

So the AI isn't randomly deciding the format.

Your prompt controls the desired output structure.

11. Now let's understand "Select text to explain"

When you select:

Podcast

and choose:

Short
Medium
Long

the backend route involved is:

app.post('/api/explain', authMw, async (req, res) => {

This is also in:

server/newRoutes.ts

12. What happens when you select "Podcast"?

The frontend sends something like:

{
  "text": "Podcast",
  "mode": "short"
}

to:

POST /api/explain

The backend receives:

const { text, mode, style, duration, coverage } = req.body;

Then checks:

if (!text) {
  return res.status(400).json({
    message: "Text is required"
  });
}

Then it checks the allowed modes:
const allowedModes = new Set([
  "short",
  "medium",
  "long",
  "comprehensive"
]);

So your application supports:

short
medium
long
comprehensive

13. Then newRoutes.ts calls explainText()

This line is the key:

const explanation = await explainText(
  text,
  validMode,
  validStyle,
  options
);

explainText() is in:

server/gemini.ts

So the flow is:
User selects "Podcast"
        ↓
Frontend
        ↓
POST /api/explain
        ↓
newRoutes.ts
        ↓
explainText()
        ↓
gemini.ts
        ↓
Gemini 2.5 Flash
        ↓
Explanation
        ↓
Frontend

14. How does Short / Medium / Long actually work?

This is particularly interesting because your application doesn't use three different AI models.

It uses the same Gemini model, but changes the prompt instructions and word limit.

In gemini.ts:

const targets = { 
  short: style === "teacher" ? 20 : 10, 
  medium: style === "teacher" ? 40 : 20, 
  long: style === "teacher" ? 100 : 50 
};

15. Gemini receives the selected text

The prompt is:

const prompt =
  `Explain the text for a student. ${styleHint}

  TEXT:
  "${text}"`;

If you selected:

Podcast

the AI essentially receives:

Explain the text for a student.

Write a single, plain sentence in about 10 words...

TEXT:
"Podcast"

Gemini then generates an explanation.

For example: A podcast is an audio program available online.

"How does your application generate a summary from a YouTube video?"

You can say:

"When the user enters a YouTube URL and clicks Generate, the frontend sends a POST request to /api/summaries. The request is handled by newRoutes.ts. First, I extract the YouTube video ID and use youtube.ts to retrieve the video's metadata and available captions. The transcript and video information are then passed to summarizeYouTubeVideo() in gemini.ts, where I construct a prompt and send it to Gemini 2.5 Flash through the Google GenAI SDK. Gemini generates a structured summary with sections such as Overview, Key Points, Details, and Takeaways. The generated summary is then stored in MongoDB through mongoStorage.ts and returned to the frontend for display."

And for Select to Explain:

"When the user selects text, the frontend sends the selected text along with the selected explanation mode, such as short, medium, or long, to /api/explain. newRoutes.ts validates the mode and calls explainText() in gemini.ts. The function creates a prompt based on the selected length and sends it to Gemini 2.5 Flash. The response is then cleaned and limited to the required word count before being returned to the frontend."