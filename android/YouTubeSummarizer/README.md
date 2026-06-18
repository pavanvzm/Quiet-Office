# YouTube Summarizer - Android App

AI-powered YouTube video summarization app built with React Native and Expo.

## Features

- 🎬 **Auto Transcript Extraction** - Fetches YouTube video transcripts automatically
- 🧠 **AI-Powered Analysis** - Generates structured summaries using LLMs
- 🌐 **Multilingual Support** - Outputs in English or Telugu (తెలుగు)
- 📋 **Copy to Clipboard** - One-tap summary export
- 📱 **Native Android Experience** - Built with Expo for optimal performance

## Prerequisites

- Node.js 18+
- npm or yarn
- Android Studio (for emulator testing)
- Expo CLI (or use Expo Go app)

## Setup

### 1. Install Dependencies

```bash
cd YouTubeSummarizer
npm install
```

### 2. Generate Native Android Project

```bash
npx expo prebuild --platform android
```

### 3. Run on Android Emulator

```bash
# Start Metro bundler
npx expo start

# In another terminal, run on Android
npx expo run:android
```

### 4. Build APK (for testing without Metro)

```bash
cd android
./gradlew assembleDebug
```

The APK will be available at:
`android/app/build/outputs/apk/debug/app-debug.apk`

## Backend Connection

The app connects to the backend API at:
- **Emulator**: `http://10.0.2.2:8000` (localhost from Android emulator)
- **Device**: Update `API_BASE_URL` in `src/services/api.ts` to your server's IP

Make sure the backend server is running:

```bash
cd ../../backend
pip install -r requirements.txt
export OPENAI_API_KEY=your_api_key
uvicorn main:app --host 0.0.0.0 --port 8000
```

## Project Structure

```
YouTubeSummarizer/
├── App.tsx                    # Main app entry point
├── src/
│   ├── screens/
│   │   └── LandingPage.tsx   # Main landing page UI
│   ├── components/
│   │   └── YouTubeIcon.tsx   # YouTube icon component
│   ├── services/
│   │   └── api.ts            # API client
│   └── types/
│       └── index.ts          # TypeScript interfaces
├── android/                   # Native Android project
└── package.json
```

## App Screens

### Landing Page
- Clean, modern dark theme UI
- YouTube URL input with paste button
- Language toggle (English / Telugu)
- Generate Summary button

### Results View
- Video thumbnail display
- Title and language badge
- Overview section
- 5 Key Takeaways
- 3 Key Timestamps
- Copy to Clipboard button

## Configuration

### API URL
Update in `src/services/api.ts`:
```typescript
const API_BASE_URL = 'http://YOUR_SERVER_IP:8000';
```

### App Package Name
Configured in `app.json`:
```json
{
  "android": {
    "package": "com.aihands.youtubeSummarizer"
  }
}
```

## Tech Stack

- **Expo SDK 52** - React Native framework
- **TypeScript** - Type safety
- **Axios** - HTTP client
- **Expo Clipboard** - Clipboard access
- **React Native** - Mobile UI framework

## License

MIT License
