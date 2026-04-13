import './globals.css'
import type { Metadata, Viewport } from 'next'
import Providers from '@/components/Providers'
import { ConvexClientProvider } from '@/components/ConvexClientProvider'
import Layout from '@/components/Layout'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'

export const metadata: Metadata = {
  title: 'SuperApp — Chat, Rides, Food & More',
  description: 'The ultimate everything app — WhatsApp + Uber + Zomato + OLX in one unified platform.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SuperApp',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
}

export const viewport: Viewport = {
  themeColor: '#7c3aed',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body suppressHydrationWarning={true}>
        <ServiceWorkerRegistrar />
        <ConvexClientProvider>
          <Providers>
            <Layout>
              {children}
            </Layout>
          </Providers>
        </ConvexClientProvider>
      </body>
    </html>
  )
}
