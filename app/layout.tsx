import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Mess Attendance System',
  description: 'Manage mess attendance and payments for your customers',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
