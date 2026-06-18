# YouTube Video Summarizer

AI-powered YouTube video summarization with multilingual support (English and Telugu).

## Features

- 🎬 **Auto Transcript Extraction** - Fetches YouTube video transcripts automatically
- 🧠 **AI-Powered Analysis** - Generates structured summaries using LLMs
- 🌐 **Multilingual Support** - Outputs in English or natural Telugu
- 📋 **Copy to Clipboard** - One-click summary export
- 🎨 **Modern Dark UI** - Sleek, responsive interface with animations
- 📱 **Cross-Platform** - Web, Android (Expo), and iOS support

## Project Structure

```
Quiet-Office/
├── backend/                 # Python FastAPI backend
│   ├── agent.py            # YouTube summarizer agent module
│   ├── main.py            # FastAPI server & endpoints
│   ├── requirements.txt   # Python dependencies
│   └── .env.example       # Environment variables template
│
├── frontend/               # Next.js web interface
│   ├── src/
│   │   ├── app/           # Next.js App Router pages
│   │   ├── components/    # React components
│   │   └── lib/          # Utilities & API client
│   ├── package.json
│   └── .env.example
│
├── android/                # Android mobile app (Expo/React Native)
│   └── YouTubeSummarizer/
│       ├── src/
│       │   ├── screens/   # App screens
│       │   ├── components/ # UI components
│       │   ├── services/   # API client
│       │   └── types/     # TypeScript types
│       └── README.md
│
└── README.md
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- OpenAI API key

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# Run server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup (Web)

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local if backend URL differs

# Run development server
npm run dev
```

### Android App Setup

```bash
cd android/YouTubeSummarizer

# Install dependencies
npm install

# Generate native Android project
npx expo prebuild --platform android

# Run on emulator/device
npx expo run:android

# Or build APK
cd android && ./gradlew assembleDebug
```

### Access the Application

- **Frontend (Web)**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Android App**: Build from Expo project

## API Reference

### POST `/summarize`

Summarize a YouTube video.

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=...",
  "language": "en"  // "en" for English, "te" for Telugu
}
```

**Response:**
```json
{
  "success": true,
  "video_id": "dQw4w9WgXcQ",
  "thumbnail_url": "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
  "title": "Video Title",
  "overview": "A 3-sentence overview of the video content...",
  "key_takeaways": [
    "Key insight 1",
    "Key insight 2",
    "Key insight 3",
    "Key insight 4",
    "Key insight 5"
  ],
  "timestamps": [
    {"timestamp": "1:30", "description": "Introduction..."},
    {"timestamp": "5:45", "description": "Main topic..."},
    {"timestamp": "12:20", "description": "Conclusion..."}
  ],
  "language": "en"
}
```

### GET `/health`

Health check endpoint.

## Environment Variables

### Backend (.env)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes | - | OpenAI API key for LLM |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | OpenAI model to use |

### Frontend (.env.local)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:8000` | Backend API URL |

## Agent Architecture

The backend uses a modular agent design with three independent tools:

1. **VideoFetcherTool** - Extracts video metadata and transcripts from YouTube
2. **ContentAnalyzerTool** - Analyzes content and generates structured summaries using LLMs
3. **TeluguLocalizerTool** - Translates summaries into natural, conversational Telugu

This modular design allows each tool to be tested independently.

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **LangChain** - LLM orchestration
- **youtube-transcript-api** - YouTube transcript fetching
- **OpenAI** - GPT-4o-mini for analysis and translation

### Frontend
- **Next.js 14+** - React framework with App Router
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animations and transitions
- **TypeScript** - Type safety

### Mobile App
- **Expo SDK** - React Native framework
- **React Native** - Mobile UI framework
- **Axios** - HTTP client for API calls
- **Expo Clipboard** - Clipboard functionality

## License

MIT License - See LICENSE file for details.
