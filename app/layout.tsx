import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://cpns.agentai.my.id"
  ),
  title: {
    default: "NusaCAT — Platform Tryout, Latihan & Duet SKD CPNS 2026 (CAT BKN)",
    template: "%s | NusaCAT SKD CPNS 2026",
  },
  description:
    "Platform simulasi CAT BKN, latihan soal ber-pembahasan, dan Duet Battle SKD CPNS 2026 berbasis KepmenPANRB No. 674/2026 dengan 1.100 bank soal tervalidasi dan sistem anti-kecurangan.",
  openGraph: {
    title: "NusaCAT — Tryout, Latihan & Duet SKD CPNS 2026 (CAT BKN)",
    description:
      "Simulasi CAT BKN 110 soal/100 menit, mode latihan + pembahasan, Duet Battle Room, dan anti-kecurangan.",
    url: "https://cpns.agentai.my.id",
    siteName: "NusaCAT SKD CPNS 2026",
    images: [{ url: "/images/hero-banner.jpg", width: 1200, height: 675 }],
    locale: "id_ID",
    type: "website",
  },
  keywords: [
    "Tryout CPNS 2026",
    "CAT BKN",
    "SKD CPNS",
    "TWK TIU TKP",
    "KepmenPANRB 674 2026",
    "Duet Tryout CPNS",
    "Bank Soal CPNS Gratis",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0F2942" },
    { media: "(prefers-color-scheme: dark)", color: "#0B131E" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('nusacat_theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased min-h-screen overflow-x-hidden selection:bg-navy-900 selection:text-white">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
