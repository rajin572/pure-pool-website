import type { Metadata } from "next";
import { Onest } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import { siteConfig } from "@/lib/site-config";
import { translateGuardScript } from "@/lib/translateGuard";
import "./globals.css";

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // globals.css sets smooth scrolling; this tells Next.js so route changes still jump to the top
      data-scroll-behavior="smooth"
      className={`${onest.variable} font-['Onest'] h-full antialiased`}
    >
      <body className={`${onest.className} min-h-full flex flex-col bg-background-color! font-['Onest']`}>
        {/* Keeps the site from crashing when a visitor uses browser translation */}
        <Script id="translate-guard" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: translateGuardScript }} />
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
