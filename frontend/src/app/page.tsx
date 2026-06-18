'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { summarizeVideo, validateYouTubeUrl } from '@/lib/api';
import { SummarizeResponse, Language, TimestampSegment } from '@/lib/types';

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

// YouTube Icon Component
const YouTubeIcon = ({ className = '' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0C.488 3.45.029 5.804 0 12c.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0C23.512 20.55 23.971 18.196 24 12c-.029-6.185-.484-8.549-4.385-8.816zM9 16V8l8 3.993L9 16z" />
  </svg>
);

// Loading Spinner Component
const LoadingSpinner = () => (
  <div className="flex flex-col items-center gap-6">
    <div className="relative">
      <div className="w-20 h-20 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-0.5">
        <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center">
          <YouTubeIcon className="w-8 h-8 text-red-500" />
        </div>
      </div>
      <div className="absolute inset-0 rounded-full border-2 border-purple-500 pulse-ring" />
      <div
        className="absolute inset-0 rounded-full border-2 border-pink-500 pulse-ring"
        style={{ animationDelay: '0.5s' }}
      />
    </div>
    <div className="text-center">
      <p className="text-white font-medium mb-1">Analyzing Video</p>
      <p className="text-gray-400 text-sm">Fetching transcript and generating summary...</p>
    </div>
    <div className="flex gap-2">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-purple-500 rounded-full"
          animate={{
            y: [0, -10, 0],
            opacity: [0.5, 1, 0.5],
          }}
          transition={{
            duration: 0.6,
            repeat: Infinity,
            delay: i * 0.1,
          }}
        />
      ))}
    </div>
  </div>
);

// Language Toggle Component
const LanguageToggle = ({
  language,
  onChange,
}: {
  language: Language;
  onChange: (lang: Language) => void;
}) => (
  <div className="flex items-center gap-3">
    <span
      className={`text-sm font-medium transition-colors ${
        language === 'en' ? 'text-white' : 'text-gray-500'
      }`}
    >
      English
    </span>
    <button
      onClick={() => onChange(language === 'en' ? 'te' : 'en')}
      className="relative w-14 h-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900"
      aria-label="Toggle language"
    >
      <motion.div
        className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center text-xs font-bold"
        animate={{ left: language === 'en' ? '4px' : '35px' }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        {language === 'en' ? 'EN' : 'తె'}
      </motion.div>
    </button>
    <span
      className={`text-sm font-medium transition-colors ${
        language === 'te' ? 'text-white telugu-text' : 'text-gray-500 telugu-text'
      }`}
    >
      తెలుగు
    </span>
  </div>
);

// Error Display Component
const ErrorDisplay = ({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) => (
  <motion.div
    {...fadeInUp}
    className="glass rounded-2xl p-6 border border-red-500/30 bg-red-500/10"
  >
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
        <svg
          className="w-5 h-5 text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <div className="flex-1">
        <h3 className="text-white font-semibold mb-1">Error</h3>
        <p className="text-gray-400 text-sm">{error}</p>
      </div>
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm font-medium transition-colors"
      >
        Try Again
      </button>
    </div>
  </motion.div>
);

// Results Card Component
const ResultsCard = ({
  result,
  language,
}: {
  result: SummarizeResponse;
  language: Language;
}) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    if (!result.title || !result.overview) return;

    const textToCopy = `
${result.title}

Overview:
${result.overview}

Key Takeaways:
${result.key_takeaways?.map((t, i) => `${i + 1}. ${t}`).join('\n') || ''}

Timestamps:
${result.timestamps?.map((t) => `${t.timestamp} - ${t.description}`).join('\n') || ''}
    `.trim();

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const isTelugu = language === 'te';

  return (
    <motion.div {...fadeInUp} className="space-y-6">
      {/* Video Thumbnail and Title */}
      <div className="glass rounded-2xl p-4 flex gap-4">
        {result.thumbnail_url && (
          <div className="relative w-32 h-20 rounded-lg overflow-hidden flex-shrink-0">
            <Image
              src={result.thumbnail_url}
              alt={result.title || 'Video thumbnail'}
              fill
              className="object-cover"
              unoptimized
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
              <YouTubeIcon className="w-8 h-8 text-white" />
            </div>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h2
            className={`text-white font-semibold text-lg leading-tight mb-2 ${
              isTelugu ? 'telugu-text' : ''
            }`}
          >
            {result.title}
          </h2>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>Video ID: {result.video_id}</span>
            <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded text-xs">
              {isTelugu ? 'తెలుగు' : 'English'}
            </span>
          </div>
        </div>
      </div>

      {/* Overview Section */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3
            className={`text-white font-semibold flex items-center gap-2 ${
              isTelugu ? 'telugu-text' : ''
            }`}
          >
            <svg
              className="w-5 h-5 text-purple-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Overview
          </h3>
        </div>
        <p
          className={`text-gray-300 leading-relaxed ${isTelugu ? 'telugu-text text-lg' : ''}`}
        >
          {result.overview}
        </p>
      </div>

      {/* Key Takeaways Section */}
      <div className="glass rounded-2xl p-6">
        <h3
          className={`text-white font-semibold flex items-center gap-2 mb-4 ${
            isTelugu ? 'telugu-text' : ''
          }`}
        >
          <svg
            className="w-5 h-5 text-yellow-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
            />
          </svg>
          Key Takeaways
        </h3>
        <ul className="space-y-3">
          {result.key_takeaways?.map((takeaway, index) => (
            <motion.li
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                {index + 1}
              </span>
              <span
                className={`text-gray-300 ${isTelugu ? 'telugu-text' : ''}`}
              >
                {takeaway}
              </span>
            </motion.li>
          ))}
        </ul>
      </div>

      {/* Timestamps Section */}
      <div className="glass rounded-2xl p-6">
        <h3
          className={`text-white font-semibold flex items-center gap-2 mb-4 ${
            isTelugu ? 'telugu-text' : ''
          }`}
        >
          <svg
            className="w-5 h-5 text-blue-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          Key Timestamps
        </h3>
        <div className="space-y-3">
          {result.timestamps?.map((ts, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center gap-4 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded font-mono text-sm">
                {ts.timestamp}
              </span>
              <span
                className={`text-gray-300 flex-1 ${isTelugu ? 'telugu-text' : ''}`}
              >
                {ts.description}
              </span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Copy to Clipboard Button */}
      <motion.button
        onClick={copyToClipboard}
        className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {copied ? (
          <>
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            Copied!
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            Copy Summary to Clipboard
          </>
        )}
      </motion.button>
    </motion.div>
  );
};

// Main Page Component
export default function Home() {
  const [url, setUrl] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SummarizeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setError(null);

    if (!url.trim()) {
      setUrlError('Please enter a YouTube URL');
      return;
    }

    if (!validateYouTubeUrl(url)) {
      setUrlError('Please enter a valid YouTube URL');
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const response = await summarizeVideo({ url, language });
      if (response.success) {
        setResult(response);
      } else {
        setError(response.error || 'Failed to summarize video');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setUrl('');
    setResult(null);
    setError(null);
    setUrlError(null);
  };

  return (
    <main className="min-h-screen px-4 py-8 md:py-16">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          {...staggerContainer}
          initial="initial"
          animate="animate"
          className="text-center mb-12"
        >
          <motion.div {...fadeInUp} className="flex items-center justify-center gap-3 mb-4">
            <YouTubeIcon className="w-12 h-12 text-red-500" />
            <h1 className="text-4xl md:text-5xl font-bold text-white">
              YouTube{' '}
              <span className="gradient-text">Summarizer</span>
            </h1>
          </motion.div>
          <motion.p
            {...fadeInUp}
            className="text-gray-400 text-lg max-w-md mx-auto"
          >
            Transform any YouTube video into structured insights with AI-powered
            analysis in seconds.
          </motion.p>
        </motion.div>

        {/* Input Form */}
        <AnimatePresence mode="wait">
          {!result && !isLoading && (
            <motion.div
              key="input-form"
              {...fadeInUp}
              className="glass rounded-2xl p-6 mb-8"
            >
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* YouTube URL Input */}
                <div>
                  <label
                    htmlFor="youtube-url"
                    className="block text-sm font-medium text-gray-300 mb-2"
                  >
                    YouTube URL
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <YouTubeIcon className="w-5 h-5 text-red-500" />
                    </div>
                    <input
                      type="text"
                      id="youtube-url"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        setUrlError(null);
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={`w-full pl-12 pr-4 py-3 bg-gray-800/50 border ${
                        urlError ? 'border-red-500' : 'border-gray-700'
                      } rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all`}
                    />
                  </div>
                  {urlError && (
                    <p className="mt-2 text-sm text-red-400">{urlError}</p>
                  )}
                </div>

                {/* Language Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Output Language</p>
                    <LanguageToggle language={language} onChange={setLanguage} />
                  </div>
                </div>

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={!url.trim()}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  Generate Summary
                </motion.button>
              </form>

              {/* Feature Pills */}
              <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-gray-700/50">
                <span className="px-3 py-1 bg-gray-800/50 text-gray-400 text-xs rounded-full">
                  🎬 Auto Transcript Extraction
                </span>
                <span className="px-3 py-1 bg-gray-800/50 text-gray-400 text-xs rounded-full">
                  🧠 AI-Powered Analysis
                </span>
                <span className="px-3 py-1 bg-gray-800/50 text-gray-400 text-xs rounded-full">
                  🌐 Multi-language Support
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass rounded-2xl p-12 flex flex-col items-center"
            >
              <LoadingSpinner />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        <AnimatePresence>
          {error && !isLoading && (
            <ErrorDisplay error={error} onRetry={handleReset} />
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {result?.success && !isLoading && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ResultsCard result={result} language={language} />
              
              {/* New Search Button */}
              <div className="mt-6 text-center">
                <button
                  onClick={handleReset}
                  className="px-6 py-2 text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-2 mx-auto"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Summarize Another Video
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-16 text-center text-gray-500 text-sm">
          <p>
            Powered by AI • Supports English and Telugu •{' '}
            <a
              href="https://github.com/ytdl-org/youtube-dl"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-400 hover:text-purple-300 transition-colors"
            >
              YouTube Transcript API
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
