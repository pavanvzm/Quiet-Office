// Landing Page Screen - Main interface for YouTube Summarizer

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SummarizeResponse, Language, AppState } from '../types';
import { summarizeVideo, validateYouTubeUrl } from '../services/api';

export const LandingPage: React.FC = () => {
  const [url, setUrl] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [appState, setAppState] = useState<AppState>('idle');
  const [result, setResult] = useState<SummarizeResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    // Validate URL
    if (!url.trim()) {
      Alert.alert('Error', 'Please enter a YouTube URL');
      return;
    }

    if (!validateYouTubeUrl(url)) {
      Alert.alert('Invalid URL', 'Please enter a valid YouTube URL');
      return;
    }

    setAppState('loading');
    setErrorMessage('');
    setResult(null);

    try {
      const response = await summarizeVideo({ url, language });
      
      if (response.success) {
        setResult(response);
        setAppState('success');
      } else {
        setErrorMessage(response.error || 'Failed to summarize video');
        setAppState('error');
      }
    } catch (error) {
      setErrorMessage('An unexpected error occurred');
      setAppState('error');
    }
  };

  const handleReset = () => {
    setUrl('');
    setResult(null);
    setErrorMessage('');
    setAppState('idle');
    setCopied(false);
  };

  const copyToClipboard = async () => {
    if (!result) return;

    const textToCopy = `
${result.title}

Overview:
${result.overview}

Key Takeaways:
${result.key_takeaways?.map((t, i) => `${i + 1}. ${t}`).join('\n') || ''}

Timestamps:
${result.timestamps?.map((t) => `${t.timestamp} - ${t.description}`).join('\n') || ''}
    `.trim();

    await Clipboard.setStringAsync(textToCopy);
    setCopied(true);
    
    setTimeout(() => setCopied(false), 2000);
  };

  const pasteFromClipboard = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      setUrl(text);
    }
  };

  // Render Loading State
  const renderLoading = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#8B5CF6" />
      <Text style={styles.loadingText}>Analyzing Video...</Text>
      <Text style={styles.loadingSubtext}>Fetching transcript and generating summary</Text>
    </View>
  );

  // Render Error State
  const renderError = () => (
    <View style={styles.errorContainer}>
      <View style={styles.errorIcon}>
        <Text style={styles.errorIconText}>!</Text>
      </View>
      <Text style={styles.errorTitle}>Error</Text>
      <Text style={styles.errorMessage}>{errorMessage}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={handleReset}>
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  // Render Results
  const renderResults = () => (
    <ScrollView style={styles.resultsContainer} showsVerticalScrollIndicator={false}>
      {/* Video Thumbnail */}
      {result?.thumbnail_url && (
        <View style={styles.thumbnailContainer}>
          <Image
            source={{ uri: result.thumbnail_url }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        </View>
      )}

      {/* Title */}
      <Text style={styles.videoTitle}>{result?.title}</Text>
      <View style={styles.languageBadge}>
        <Text style={styles.languageBadgeText}>
          {result?.language === 'te' ? 'తెలుగు' : 'English'}
        </Text>
      </View>

      {/* Overview */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <Text style={styles.overviewText}>{result?.overview}</Text>
      </View>

      {/* Key Takeaways */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Takeaways</Text>
        {result?.key_takeaways?.map((takeaway, index) => (
          <View key={index} style={styles.takeawayItem}>
            <View style={styles.takeawayNumber}>
              <Text style={styles.takeawayNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.takeawayText}>{takeaway}</Text>
          </View>
        ))}
      </View>

      {/* Timestamps */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Timestamps</Text>
        {result?.timestamps?.map((ts, index) => (
          <View key={index} style={styles.timestampItem}>
            <View style={styles.timestampBadge}>
              <Text style={styles.timestampText}>{ts.timestamp}</Text>
            </View>
            <Text style={styles.timestampDescription}>{ts.description}</Text>
          </View>
        ))}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.copyButton]}
          onPress={copyToClipboard}
        >
          <Text style={styles.copyButtonText}>
            {copied ? '✓ Copied!' : 'Copy Summary'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.newButton]}
          onPress={handleReset}
        >
          <Text style={styles.newButtonText}>New Video</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoIcon}>▶</Text>
          </View>
          <Text style={styles.title}>YouTube Summarizer</Text>
          <Text style={styles.subtitle}>
            Get instant AI-powered summaries of any YouTube video
          </Text>
        </View>

        {/* Input Section - Only show when idle or has input */}
        {appState !== 'success' && (
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>YouTube URL</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Paste YouTube link here..."
                placeholderTextColor="#6B7280"
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <TouchableOpacity style={styles.pasteButton} onPress={pasteFromClipboard}>
                <Text style={styles.pasteButtonText}>Paste</Text>
              </TouchableOpacity>
            </View>

            {/* Language Toggle */}
            <View style={styles.languageSection}>
              <Text style={styles.inputLabel}>Output Language</Text>
              <View style={styles.languageToggle}>
                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    language === 'en' && styles.languageOptionActive,
                  ]}
                  onPress={() => setLanguage('en')}
                >
                  <Text
                    style={[
                      styles.languageOptionText,
                      language === 'en' && styles.languageOptionTextActive,
                    ]}
                  >
                    English
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    language === 'te' && styles.languageOptionActive,
                  ]}
                  onPress={() => setLanguage('te')}
                >
                  <Text
                    style={[
                      styles.languageOptionText,
                      language === 'te' && styles.languageOptionTextActive,
                    ]}
                  >
                    తెలుగు
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Summarize Button */}
            <TouchableOpacity
              style={[
                styles.summarizeButton,
                appState === 'loading' && styles.summarizeButtonDisabled,
              ]}
              onPress={handleSummarize}
              disabled={appState === 'loading'}
            >
              {appState === 'loading' ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.summarizeButtonText}>Generate Summary</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Loading State */}
        {appState === 'loading' && renderLoading()}

        {/* Error State */}
        {appState === 'error' && renderError()}

        {/* Results State */}
        {appState === 'success' && result && renderResults()}

        {/* Features */}
        {appState === 'idle' && (
          <View style={styles.features}>
            <Text style={styles.featuresTitle}>Features</Text>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>🎬</Text>
              <Text style={styles.featureText}>Auto Transcript Extraction</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>🧠</Text>
              <Text style={styles.featureText}>AI-Powered Analysis</Text>
            </View>
            <View style={styles.featureItem}>
              <Text style={styles.featureIcon}>🌐</Text>
              <Text style={styles.featureText}>English & Telugu Support</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF0000',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoIcon: {
    color: '#FFFFFF',
    fontSize: 28,
    marginLeft: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 280,
  },
  inputSection: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
    marginBottom: 20,
  },
  input: {
    flex: 1,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  pasteButton: {
    paddingHorizontal: 20,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pasteButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  languageSection: {
    marginBottom: 24,
  },
  languageToggle: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 4,
  },
  languageOption: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  languageOptionActive: {
    backgroundColor: '#8B5CF6',
  },
  languageOptionText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '500',
  },
  languageOptionTextActive: {
    color: '#FFFFFF',
  },
  summarizeButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  summarizeButtonDisabled: {
    opacity: 0.7,
  },
  summarizeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
  },
  loadingSubtext: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 8,
  },
  errorContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIconText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  errorMessage: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  resultsContainer: {
    flex: 1,
  },
  thumbnailContainer: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#1E293B',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  videoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  languageBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 24,
  },
  languageBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  overviewText: {
    color: '#CBD5E1',
    fontSize: 15,
    lineHeight: 24,
  },
  takeawayItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 10,
  },
  takeawayNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  takeawayNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  takeawayText: {
    flex: 1,
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 20,
  },
  timestampItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 10,
  },
  timestampBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 12,
  },
  timestampText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  timestampDescription: {
    flex: 1,
    color: '#CBD5E1',
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 32,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  copyButton: {
    backgroundColor: '#8B5CF6',
  },
  copyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  newButton: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  newButtonText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '600',
  },
  features: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  featureText: {
    color: '#CBD5E1',
    fontSize: 14,
  },
});

export default LandingPage;
