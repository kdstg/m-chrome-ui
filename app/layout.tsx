import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { UISystemProvider } from "@/components/providers/ui-system-provider";
import "@/styles/tokens.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_REGISTRY_URL || "http://localhost:3000"
  ),
  title: {
    default: "M-Chrome UI — Monochrome-First Open-Code React Primitives",
    template: "%s · M-Chrome UI",
  },
  description:
    "Architectural, accessible React 19 UI primitives built with Tailwind CSS and motion/react. Zero black-box lock-in — install standalone source directly via CLI or copy-paste.",
  openGraph: {
    title: "M-Chrome UI — Monochrome-First Open-Code React Primitives",
    description:
      "Architectural, accessible React 19 UI primitives built with Tailwind CSS and motion/react. Zero black-box lock-in — install standalone source directly via CLI or copy-paste.",
    type: "website",
    siteName: "M-Chrome UI",
  },
  twitter: {
    card: "summary_large_image",
    title: "M-Chrome UI — Monochrome-First Open-Code React Primitives",
    description:
      "Architectural, accessible React 19 UI primitives built with Tailwind CSS and motion/react. Zero black-box lock-in — install standalone source directly via CLI or copy-paste.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-density="default"
      className={`${manrope.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-[var(--ui-bg)] text-[var(--ui-fg)]">
        <UISystemProvider>{children}</UISystemProvider>
      </body>
    </html>
  );
}
