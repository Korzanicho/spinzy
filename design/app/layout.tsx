import type { Metadata, Viewport } from 'next'
import { Nunito } from 'next/font/google'
import './globals.css'

const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-nunito' })
export const metadata: Metadata = { title: 'Spinzy — koło dobrej zabawy', description: 'Zbierz ekipę, zakręć kołem i daj się zaskoczyć.' }
export const viewport: Viewport = { themeColor: '#11121e', width: 'device-width', initialScale: 1 }
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="pl" className="bg-background"><body className={`${nunito.variable} font-sans antialiased`}>{children}</body></html>
}
