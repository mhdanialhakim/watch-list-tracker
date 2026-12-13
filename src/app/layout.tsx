import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import "./globals.css";

// The variable names must match what globals.css expects (--font-sans / --font-geist-mono).
const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Watch Tracker",
  description: "Track the anime, movies and shows you watch.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* One provider for every Tooltip: hovering from one to the next opens it instantly. */}
        <TooltipProvider>{children}</TooltipProvider>
        {/* Global toasts: trigger them anywhere on the client with notify (src/lib/notify.ts). */}
        <Toaster />
      </body>
    </html>
  );
}
