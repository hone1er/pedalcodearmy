import "@/styles/globals.css";
import {
  Barlow_Condensed,
  IBM_Plex_Sans,
  Space_Mono,
} from "next/font/google";
import { type Metadata } from "next";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pedal Code Army",
    template: "%s | Pedal Code Army",
  },
  description:
    "A website for the Pedal Code Army moped gang. An East Bay moped gang that rides together, skates together, and wrenches together. Come join the madness!",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
  metadataBase: new URL("https://pedalcodearmy.com"),
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Pedal Code Army",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${barlowCondensed.variable} ${ibmPlexSans.variable} ${spaceMono.variable}`}
    >
      <body className="bg-paper font-sans text-ink">
        <Providers>
          <div className="flex min-h-screen flex-col bg-paper text-ink">
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
