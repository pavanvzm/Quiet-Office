"""FastAPI Server for YouTube Video Summarizer.

This module provides the REST API endpoints for the YouTube summarization service.
"""

import os
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator

from agent import YouTubeSummarizerAgent


# Request/Response Models
class SummarizeRequest(BaseModel):
    """Request model for video summarization."""
    url: str = Field(..., description="YouTube video URL")
    language: Literal["en", "te"] = Field(default="en", description="Target language: 'en' for English, 'te' for Telugu")
    
    @field_validator('url')
    @classmethod
    def validate_youtube_url(cls, v: str) -> str:
        """Validate that the URL is a valid YouTube URL."""
        import re
        patterns = [
            r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)[a-zA-Z0-9_-]{11}',
            r'youtube\.com/v/[a-zA-Z0-9_-]{11}',
        ]
        if not any(re.search(pattern, v) for pattern in patterns):
            raise ValueError('Invalid YouTube URL format')
        return v


class TimestampSegment(BaseModel):
    """Model for timestamped video segment."""
    timestamp: str
    description: str


class SummarizeResponse(BaseModel):
    """Response model for video summarization."""
    success: bool
    video_id: str | None = None
    thumbnail_url: str | None = None
    title: str | None = None
    overview: str | None = None
    key_takeaways: list[str] | None = None
    timestamps: list[TimestampSegment] | None = None
    language: str | None = None
    error: str | None = None


# Global agent instance
agent: YouTubeSummarizerAgent | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    global agent
    
    # Initialize agent on startup
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        print("WARNING: OPENAI_API_KEY not set. API will return errors until key is provided.")
    else:
        agent = YouTubeSummarizerAgent(api_key)
        print("YouTube Summarizer Agent initialized successfully.")
    
    yield
    
    # Cleanup on shutdown
    agent = None


# Create FastAPI application
app = FastAPI(
    title="YouTube Video Summarizer API",
    description="AI-powered YouTube video summarization with multilingual support",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "YouTube Video Summarizer API",
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """Detailed health check."""
    api_key = os.environ.get("OPENAI_API_KEY")
    return {
        "status": "healthy",
        "agent_initialized": agent is not None,
        "api_key_configured": api_key is not None
    }


@app.post("/summarize", response_model=SummarizeResponse)
async def summarize_video(request: SummarizeRequest):
    """
    Summarize a YouTube video.
    
    This endpoint extracts the video transcript and generates:
    - A 3-sentence overview
    - 5 key takeaways
    - 3 important timestamps
    
    Optionally translates to Telugu if requested.
    """
    global agent
    
    # Check if agent is initialized
    if agent is None:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise HTTPException(
                status_code=503,
                detail="Service not properly initialized. Please set OPENAI_API_KEY environment variable."
            )
        agent = YouTubeSummarizerAgent(api_key)
    
    try:
        # Process the video
        result = agent.process(request.url, request.language)
        
        if result.get("success"):
            return SummarizeResponse(
                success=True,
                video_id=result.get("video_id"),
                thumbnail_url=result.get("thumbnail_url"),
                title=result.get("title"),
                overview=result.get("overview"),
                key_takeaways=result.get("key_takeaways"),
                timestamps=[
                    TimestampSegment(**ts) for ts in result.get("timestamps", [])
                ],
                language=result.get("language")
            )
        else:
            return SummarizeResponse(
                success=False,
                error=result.get("error", "Unknown error occurred"),
                video_id=result.get("video_id"),
                thumbnail_url=result.get("thumbnail_url")
            )
            
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        # Log the error in production
        print(f"Error processing video: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred while processing the video: {str(e)}"
        )


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    """Custom HTTP exception handler."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.detail}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
