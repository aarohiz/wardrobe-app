import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Wardrobe Stylist',
  description: 'AI-powered outfit planner with persistent wardrobe',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
