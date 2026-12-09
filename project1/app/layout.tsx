import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import { AuthProvider } from '@/components/auth-provider'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
export const metadata: Metadata = { title: 'MEDIGUARD AI | Intelligent inventory', description: 'A clearer view of healthcare inventory and stockout risk.' }
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#f4f7fa' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className="bg-background"><body className={`${geist.variable} font-sans antialiased`}><AuthProvider>{children}</AuthProvider></body></html> }
