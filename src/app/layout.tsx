import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DigiMonk360 - Your 360° Digital Partner",
  description: "DigiMonk360 is Nepal's premier digital marketing agency, specializing in helping small and medium businesses reach new heights in the digital landscape. We combine innovative strategies with deep local market knowledge to deliver exceptional results.",
  keywords: [
    "digital marketing Nepal",
    "digital marketing agency",
    "SMB marketing",
    "small business growth",
    "brand visibility",
    "customer relationships",
    "digital transformation",
    "local market expertise",
    "Nepali businesses",
    "online presence"
  ],
  authors: [{ name: "DigiMonk360 Team" }],
  icons: {
    // Add your favicon.ico to the public folder
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "DigiMonk360 - Your 360° Digital Partner",
    description: "Nepal's premier digital marketing agency helping SMBs thrive in the digital landscape.",
    url: "https://digiMonk360.com.np",
    siteName: "DigiMonk360",
    type: "website",
    locale: "en_NP",
  },
  twitter: {
    card: "summary_large_image",
    title: "DigiMonk360 - Your 360° Digital Partner",
    description: "Nepal's premier digital marketing agency helping SMBs thrive in the digital landscape.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}