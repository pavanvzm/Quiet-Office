// API Service for YouTube Summarizer

import axios from 'axios';
import { SummarizeResponse, SummarizeRequest } from '../types';

// Backend API URL - update this to your server's IP when running on device/emulator
const API_BASE_URL = 'http://10.0.2.2:8000'; // Android emulator localhost

export const validateYouTubeUrl = (url: string): boolean => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)[a-zA-Z0-9_-]{11}/,
    /youtube\.com\/v\/[a-zA-Z0-9_-]{11}/,
  ];
  return patterns.some((pattern) => pattern.test(url));
};

export const summarizeVideo = async (
  request: SummarizeRequest
): Promise<SummarizeResponse> => {
  try {
    const response = await axios.post<SummarizeResponse>(
      `${API_BASE_URL}/summarize`,
      request,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 60000, // 60 second timeout for video processing
      }
    );
    return response.data;
  } catch (error: any) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        // Server responded with error
        return {
          success: false,
          error: error.response.data?.detail || `Server error: ${error.response.status}`,
        };
      } else if (error.request) {
        // Request made but no response
        return {
          success: false,
          error: 'Unable to connect to server. Make sure the backend is running.',
        };
      }
    }
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
    };
  }
};

export const checkHealth = async (): Promise<boolean> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`, {
      timeout: 5000,
    });
    return response.data?.status === 'healthy';
  } catch {
    return false;
  }
};
