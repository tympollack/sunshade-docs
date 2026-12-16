import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import { Inter } from 'next/font/google';
import { DocsTelemetryProvider } from '@/components/docs-telemetry-provider';

const inter = Inter({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://docs.sunshade.icu'),
  title: {
    default: 'SunShade Docs',
    template: '%s | SunShade Docs',
  },
  description: 'Central documentation portal and Living Binder engine for SunShade Systems.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'SunShade Docs',
    description: 'Central documentation portal and Living Binder engine for SunShade Systems.',
    images: [
      {
        url: '/logo.png',
        width: 680,
        height: 160,
        alt: 'SunShade Docs Logo',
      },
    ],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <DocsTelemetryProvider>
          <RootProvider
            search={{
              options: {
                type: 'static',
                api: '/api/search',
              },
            }}
          >
            {children}
          </RootProvider>
        </DocsTelemetryProvider>
      </body>
    </html>
  );
}
