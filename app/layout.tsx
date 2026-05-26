import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Autonoma Bank | Private Banking',
  description: 'Autonoma Bank Private Banking - Manage your accounts, investments, and financial services',
  generator: 'Next.js',
  icons: {
    icon: '/bank.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
