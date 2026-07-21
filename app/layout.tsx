import type { Metadata, Viewport } from 'next'
import { Inter, Geist_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { I18nProvider } from '@/lib/i18n'
import { AuthInit } from '@/components/auth-init'
import { SessionManager } from '@/components/session-manager'
import { FeaturesProvider } from '@/components/features-provider'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-inter'
})

const geistMono = Geist_Mono({ 
  subsets: ["latin"],
  variable: '--font-mono'
})

export const metadata: Metadata = {
  title: 'GovGuide AI - Government Scheme Assistant',
  description: 'Find the best government schemes based on your eligibility using AI. Discover welfare programs, subsidies, and benefits available to Indian citizens.',
  keywords: ['government schemes', 'AI assistant', 'welfare programs', 'India', 'eligibility checker'],
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${geistMono.variable} font-sans antialiased bg-background`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <I18nProvider>
            <FeaturesProvider>
              <AuthInit />
              <SessionManager />
              {children}
              <Toaster />
            </FeaturesProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
