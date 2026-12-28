import type { Metadata, Viewport } from "next";
import { TAPE_PROJECTS } from "@/data/tapes";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const firstTape = TAPE_PROJECTS[0];

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "OLDTAPE • Analog CRT & VHS Archive",
  description: "Interactive 3D VHS Tape Carousel with Optical CRT Barrel Distortion and Procedural Patina by Ferrel Rashad Akeyla.",
  authors: [{ name: "Ferrel Rashad Akeyla", url: "https://github.com/FerrelHD" }],
  creator: "Ferrel Rashad Akeyla",
  publisher: "Ferrel Rashad Akeyla",
  keywords: [
    "Cyberpunk Edgerunners",
    "VHS Archive",
    "Three.js",
    "CRT Shader",
    "Analog Portfolio",
    "Creative Developer",
    "Ferrel Rashad Akeyla",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "OLDTAPE • Analog CRT & VHS Archive",
    title: "OLDTAPE • Analog CRT & VHS Archive",
    description: "Interactive 3D VHS Tape Carousel with Optical CRT Barrel Distortion and Procedural Patina.",
    images: [
      {
        url: "/tapes/ep-01-front.webp",
        width: 1200,
        height: 630,
        alt: "OLDTAPE Cyberpunk Edgerunners VHS Tape Carousel",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OLDTAPE • Analog CRT & VHS Archive",
    description: "Interactive 3D VHS Tape Carousel with Optical CRT Barrel Distortion and Procedural Patina.",
    creator: "@FerrelHD",
    images: ["/tapes/ep-01-front.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        {/* Preload critical textures for instant LCP rendering */}
        {/* URL and CORS mode must match THREE.TextureLoader in TapeMesh, or the cover downloads twice */}
        <link
          rel="preload"
          href={`/tapes/${firstTape.id}-front.webp?v=${firstTape.wearSeed}`}
          as="image"
          type="image/webp"
          crossOrigin="anonymous"
        />
        {/* Breakpoints mirror .tv-glass in globals.css */}
        <link rel="preload" href="/brand/tv-glass.webp" as="image" type="image/webp" media="(min-width: 1025px)" />
        <link rel="preload" href="/brand/tv-glass-1280.webp" as="image" type="image/webp" media="(min-width: 701px) and (max-width: 1024px)" />
        <link rel="preload" href="/brand/tv-glass-960.webp" as="image" type="image/webp" media="(max-width: 700px)" />
      </head>
      <body className="h-full w-full bg-crt-dark overflow-hidden antialiased">
        {children}
      </body>
    </html>
  );
}

