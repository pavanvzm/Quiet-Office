"""YouTube Video Summarizer Agent Module.

This module contains the core agent logic for fetching, analyzing,
and optionally translating YouTube video content.
"""

import re
from typing import Optional
from dataclasses import dataclass
from abc import ABC, abstractmethod

from youtube_transcript_api import YouTubeTranscriptApi, VideoUnavailable, TranscriptsDisabled
from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from langchain.output_parsers import PydanticOutputParser
from pydantic import BaseModel, Field


@dataclass
class VideoMetadata:
    """Stores metadata about a YouTube video."""
    video_id: str
    title: str
    thumbnail_url: str
    transcript: str
    has_transcript: bool


@dataclass
class TimestampedSegment:
    """A segment of the video with timestamp and description."""
    timestamp: str
    description: str


class SummaryResult(BaseModel):
    """Structured output for video summary."""
    title: str = Field(description="Title of the YouTube video")
    overview: str = Field(description="A 3-sentence overview of the video content")
    key_takeaways: list[str] = Field(description="5 bullet-point key takeaways from the video")
    timestamps: list[TimestampedSegment] = Field(description="3 key timestamps with descriptions")


class VideoFetcherTool:
    """Tool for fetching YouTube video information and transcripts."""

    @staticmethod
    def extract_video_id(url: str) -> Optional[str]:
        """Extract video ID from various YouTube URL formats."""
        patterns = [
            r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]{11})',
            r'youtube\.com/v/([a-zA-Z0-9_-]{11})',
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None

    def execute(self, url: str) -> VideoMetadata:
        """Fetch video metadata and transcript from YouTube."""
        video_id = self.extract_video_id(url)
        if not video_id:
            raise ValueError("Invalid YouTube URL provided")

        try:
            transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
            
            # Try to get transcript in English first, then any available
            try:
                transcript = transcript_list.find_transcript(['en'])
            except Exception:
                try:
                    transcript = transcript_list.find_transcript(['en-US', 'en-GB'])
                except Exception:
                    transcript = transcript_list.find_transcript(['en'])
            
            transcript_data = transcript.fetch()
            transcript_text = " ".join([entry.text for entry in transcript_data])
            
            # Get video title (simplified - in production you'd use YouTube Data API)
            title = f"Video {video_id}"
            
        except TranscriptsDisabled:
            raise ValueError("Transcripts are disabled for this video")
        except VideoUnavailable:
            raise ValueError("Video is unavailable or has been removed")
        except Exception as e:
            raise ValueError(f"Could not fetch transcript: {str(e)}")

        return VideoMetadata(
            video_id=video_id,
            title=title,
            thumbnail_url=f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
            transcript=transcript_text,
            has_transcript=True
        )


class ContentAnalyzerTool:
    """Tool for analyzing video transcripts and generating summaries."""

    def __init__(self, api_key: str, model_name: str = "gpt-4o-mini"):
        """Initialize the analyzer with LLM configuration."""
        self.llm = ChatOpenAI(api_key=api_key, model=model_name, temperature=0.7)
        self.parser = PydanticOutputParser(pydantic_object=SummaryResult)

    def _create_summary_prompt(self, transcript: str, video_title: str) -> ChatPromptTemplate:
        """Create the prompt for generating video summary."""
        template = """You are an expert video content analyst. Analyze the following transcript 
from a YouTube video and provide a comprehensive summary.

Video Title: {video_title}

Transcript:
{transcript}

Your task is to generate:
1. A 3-sentence overview summarizing the main topic and purpose of the video
2. 5 bullet-point key takeaways that capture the most important insights
3. 3 key timestamps with their descriptions (these should be approximate time markers 
   based on content sections, format as "X:XX")

Format your response exactly as follows:
- Start with a brief acknowledgment of the video content
- Provide the 3-sentence overview
- List 5 key takeaways as bullet points
- List 3 timestamps with descriptions

Be concise but informative. Focus on actionable insights and key information.
"""
        return ChatPromptTemplate.from_template(template)

    def execute(self, metadata: VideoMetadata) -> SummaryResult:
        """Analyze the video transcript and generate structured summary."""
        
        # Truncate transcript if too long (to fit token limits)
        max_chars = 15000
        transcript = metadata.transcript[:max_chars] if len(metadata.transcript) > max_chars else metadata.transcript
        
        prompt = self._create_summary_prompt(transcript, metadata.title)
        
        try:
            chain = prompt | self.llm
            response = chain.invoke({
                "video_title": metadata.title,
                "transcript": transcript
            })
            
            content = response.content
            
            # Parse the response into structured format
            return self._parse_analysis(content, metadata.title)
            
        except Exception as e:
            raise RuntimeError(f"Analysis failed: {str(e)}")

    def _parse_analysis(self, content: str, fallback_title: str) -> SummaryResult:
        """Parse LLM response into structured SummaryResult."""
        
        # Extract overview (first substantial paragraph after any intro)
        lines = content.strip().split('\n')
        overview_lines = []
        in_overview = False
        
        for line in lines:
            line = line.strip()
            if 'overview' in line.lower() or 'summary' in line.lower():
                in_overview = True
                continue
            if in_overview and line and not line.startswith('-') and not line.startswith('•'):
                overview_lines.append(line)
                if len(overview_lines) >= 3:
                    break
            elif in_overview and line.startswith('-'):
                break
        
        overview = ' '.join(overview_lines) if overview_lines else "Unable to generate overview."
        
        # Extract key takeaways
        takeaways = []
        for line in lines:
            if line.strip().startswith('-') or line.strip().startswith('•'):
                takeaway = line.strip().lstrip('-• ').strip()
                if takeaway and len(takeaways) < 5:
                    takeaways.append(takeaway)
        
        # Extract timestamps
        timestamps = []
        for line in lines:
            # Look for patterns like "X:XX" or "XX:XX"
            match = re.search(r'(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–]?\s*(.+)', line)
            if match:
                timestamp = match.group(1)
                description = match.group(2).strip()
                if len(timestamps) < 3:
                    timestamps.append(TimestampedSegment(timestamp=timestamp, description=description))
        
        # Ensure we have 5 takeaways
        while len(takeaways) < 5:
            takeaways.append("Additional insight to be added.")
        
        # Ensure we have 3 timestamps
        while len(timestamps) < 3:
            timestamps.append(TimestampedSegment(timestamp="TBD", description="Key moment"))
        
        return SummaryResult(
            title=fallback_title,
            overview=overview,
            key_takeaways=takeaways[:5],
            timestamps=timestamps[:3]
        )


class TeluguLocalizerTool:
    """Tool for translating summaries into natural Telugu."""

    def __init__(self, api_key: str, model_name: str = "gpt-4o-mini"):
        """Initialize the localizer with LLM configuration."""
        self.llm = ChatOpenAI(api_key=api_key, model=model_name, temperature=0.8)

    def _create_translation_prompt(self, summary: SummaryResult) -> str:
        """Create prompt for natural Telugu translation."""
        template = """You are a native Telugu speaker and expert translator. Translate the following 
YouTube video summary into natural, conversational Telugu that sounds like it was 
written by a fluent Telugu speaker.

IMPORTANT REQUIREMENTS:
- Use natural, native-level Telugu (తెలుగు) - not robotic or overly formal translation
- Use common everyday Telugu words that people actually use in conversation
- Avoid literal word-for-word translation; adapt phrases to sound natural in Telugu
- Keep the meaning accurate but make it sound like a native speaker wrote it
- Include Telugu punctuation naturally

TRANSLATE THE FOLLOWING:

Title: {title}

Overview:
{overview}

Key Takeaways:
{key_takeaways}

Timestamps:
{timestamps}

Respond ONLY with the translated content in Telugu, formatted as follows:
Title: [Telugu title]

Overview:
[3-sentence Telugu overview]

Key Takeaways:
- [Takeaway 1 in Telugu]
- [Takeaway 2 in Telugu]
- [Takeaway 3 in Telugu]
- [Takeaway 4 in Telugu]
- [Takeaway 5 in Telugu]

Timestamps:
- [timestamp] - [description in Telugu]
- [timestamp] - [description in Telugu]
- [timestamp] - [description in Telugu]
"""
        return template.format(
            title=summary.title,
            overview=summary.overview,
            key_takeaways='\n'.join(f"- {t}" for t in summary.key_takeaways),
            timestamps='\n'.join(f"- {t.timestamp} - {t.description}" for t in summary.timestamps)
        )

    def execute(self, summary: SummaryResult) -> dict:
        """Translate summary into natural Telugu."""
        
        prompt = self._create_translation_prompt(summary)
        
        try:
            chain = ChatPromptTemplate.from_template("{text}") | self.llm
            response = chain.invoke({"text": prompt})
            
            return self._parse_translation(response.content)
            
        except Exception as e:
            raise RuntimeError(f"Telugu translation failed: {str(e)}")

    def _parse_translation(self, content: str) -> dict:
        """Parse Telugu translation response."""
        
        result = {
            "title": "",
            "overview": "",
            "key_takeaways": [],
            "timestamps": []
        }
        
        lines = content.strip().split('\n')
        current_section = None
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
                
            lower_line = line.lower()
            
            if lower_line.startswith('title:'):
                result["title"] = line.split(':', 1)[1].strip()
                current_section = "title"
            elif 'overview' in lower_line and ':' in line:
                result["overview"] = line.split(':', 1)[1].strip()
                current_section = "overview"
            elif 'key takeaway' in lower_line or 'takeaway' in lower_line:
                current_section = "takeaways"
            elif 'timestamp' in lower_line:
                current_section = "timestamps"
            elif line.startswith('-') or line.startswith('•'):
                item = line.lstrip('-• ').strip()
                if current_section == "takeaways":
                    result["key_takeaways"].append(item)
                elif current_section == "timestamps":
                    # Parse timestamp format: "X:XX - description" or "X:XX description"
                    match = re.match(r'(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–]?\s*(.+)', item)
                    if match:
                        result["timestamps"].append({
                            "timestamp": match.group(1),
                            "description": match.group(2).strip()
                        })
            elif current_section == "overview" and result["overview"]:
                # Continue overview if it's multi-line
                result["overview"] += " " + line
        
        # Fallback for overview
        if not result["overview"]:
            for i, line in enumerate(lines):
                if i > 0 and not line.startswith('-') and len(line) > 50:
                    result["overview"] = line.strip()
                    break
        
        # Ensure we have 5 takeaways
        while len(result["key_takeaways"]) < 5:
            result["key_takeaways"].append(result["key_takeaways"][-1] if result["key_takeaways"] else "అదనపు అంతర్దృష్టి")
        
        # Ensure we have 3 timestamps
        while len(result["timestamps"]) < 3:
            result["timestamps"].append({"timestamp": "TBD", "description": "ముఖ్యమైన క్షణం"})
        
        return result


class YouTubeSummarizerAgent:
    """
    Main agent class that orchestrates the YouTube video summarization process.
    
    This class coordinates three tools:
    1. VideoFetcherTool - Fetches video metadata and transcripts
    2. ContentAnalyzerTool - Analyzes content and generates structured summary
    3. TeluguLocalizerTool - Translates summary to Telugu if needed
    """

    def __init__(self, openai_api_key: str):
        """Initialize the agent with required API keys."""
        self.fetcher = VideoFetcherTool()
        self.analyzer = ContentAnalyzerTool(openai_api_key)
        self.localizer = TeluguLocalizerTool(openai_api_key)

    def process(self, youtube_url: str, target_language: str = "en") -> dict:
        """
        Process a YouTube video and generate a summary.
        
        Args:
            youtube_url: The URL of the YouTube video
            target_language: Target language - "en" for English, "te" for Telugu
            
        Returns:
            A dictionary containing the structured summary
        """
        # Step 1: Fetch video and transcript
        metadata = self.fetcher.execute(youtube_url)
        
        if not metadata.has_transcript:
            return {
                "success": False,
                "error": "Transcript not available for this video",
                "video_id": metadata.video_id,
                "thumbnail_url": metadata.thumbnail_url
            }
        
        # Step 2: Analyze and generate summary
        summary = self.analyzer.execute(metadata)
        
        # Step 3: Translate if Telugu is selected
        if target_language == "te":
            translation = self.localizer.execute(summary)
            return {
                "success": True,
                "video_id": metadata.video_id,
                "thumbnail_url": metadata.thumbnail_url,
                "title": translation["title"],
                "overview": translation["overview"],
                "key_takeaways": translation["key_takeaways"],
                "timestamps": translation["timestamps"],
                "language": "te"
            }
        
        # Return English summary
        return {
            "success": True,
            "video_id": metadata.video_id,
            "thumbnail_url": metadata.thumbnail_url,
            "title": summary.title,
            "overview": summary.overview,
            "key_takeaways": summary.key_takeaways,
            "timestamps": [
                {"timestamp": t.timestamp, "description": t.description}
                for t in summary.timestamps
            ],
            "language": "en"
        }


# Standalone function for direct usage
def summarize_video(youtube_url: str, target_language: str = "en", api_key: str = None) -> dict:
    """
    Convenience function to summarize a YouTube video.
    
    Args:
        youtube_url: The URL of the YouTube video
        target_language: Target language - "en" or "te"
        api_key: OpenAI API key (can also be set as environment variable)
        
    Returns:
        Structured summary dictionary
    """
    import os
    
    if api_key is None:
        api_key = os.environ.get("OPENAI_API_KEY")
    
    if not api_key:
        raise ValueError("OpenAI API key is required. Set OPENAI_API_KEY environment variable or pass api_key parameter.")
    
    agent = YouTubeSummarizerAgent(api_key)
    return agent.process(youtube_url, target_language)
