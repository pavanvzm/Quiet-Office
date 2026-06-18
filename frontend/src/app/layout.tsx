import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'YouTube Video Summarizer | AI-Powered Content Analysis',
  description: 'Transform YouTube videos into structured summaries with AI. Supports English and Telugu languages.',
  keywords: ['youtube', 'summarizer', 'AI', 'transcript', 'summary', 'Telugu'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
