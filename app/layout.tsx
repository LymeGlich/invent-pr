import type { Metadata } from 'next'
import { IBM_Plex_Sans_Arabic } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'نظام إدارة المخازن والمبيعات',
  description: 'نظام متكامل لإدارة المنتجات والفواتير والمخزون وحساب الأرباح والخسائر',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${ibmPlexArabic.className} antialiased`}>
        {children}
        <Toaster position="top-center" richColors dir="rtl" />
        <Analytics />
      </body>
    </html>
  )
}
