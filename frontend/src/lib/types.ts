export interface TimestampSegment {
  timestamp: string;
  description: string;
}

export interface SummarizeResponse {
  success: boolean;
  video_id?: string;
  thumbnail_url?: string;
  title?: string;
  overview?: string;
  key_takeaways?: string[];
  timestamps?: TimestampSegment[];
  language?: string;
  error?: string;
}

export interface SummarizeRequest {
  url: string;
  language: 'en' | 'te';
}

export type Language = 'en' | 'te';

export interface ApiError {
  success: false;
  error: string;
  video_id?: string;
  thumbnail_url?: string;
}
