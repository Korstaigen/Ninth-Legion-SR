import type { Metadata } from 'next'
import { Cinzel, Geist } from 'next/font/google'
import NextTopLoader from 'nextjs-toploader'
import { Analytics } from '@vercel/analytics/react'
import './globals.css'
import ClientLayout from '@/components/ClientLayout'
import { GUILD } from '@/lib/config'

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: `${GUILD.name} \u2013 ${GUILD.tagline}`,
  description:
    'Guild tool for managing loot priorities, hard reserves and raid planning for Ninth Legion.',
}

const geistSans = Geist({
  variable: '--font-geist-sans',
  display: 'swap',
  subsets: ['latin'],
})

const cinzel = Cinzel({
  variable: '--font-cinzel',
  display: 'swap',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${cinzel.variable} font-sans antialiased`}
      >
        <NextTopLoader showSpinner={false} height={2} color="#9db8ff" />

        <ClientLayout>{children}</ClientLayout>

        <Analytics />
      </body>
    </html>
  )
}
