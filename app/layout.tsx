import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "sonner"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/lib/auth"
import { RealtimeProvider } from "@/lib/realtime"
import { RealtimeNotifications } from "@/components/realtime-notifications"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "TrackDesk",
  description: "IT Asset, Ticket, and User Management System",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <RealtimeProvider>
              {children}
              <RealtimeNotifications />
              <Toaster richColors position="top-right" />
            </RealtimeProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
