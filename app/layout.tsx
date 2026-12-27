import Footer from "../components/Footer";
import InstallPrompt from "../components/InstallPrompt";
import InAppBrowserBanner from "../components/InAppBrowserBanner";
import Providers from "../components/Providers";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Serif_KR } from "next/font/google";
import Script from "next/script";
import { headers } from "next/headers";
import { getCurrentTenantTheme } from "@/lib/tenant-theme";
import "./globals.css";
import "./hanok.css";
import "./cheonundo.css";
import "./reading-preview.css";

async function isHanokSite() {
  return ((await headers()).get("x-tenant-slug") ?? "todaysaju") === "todaysaju";
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 캐릭터 테마(동양화/한복 분위기) 제목용 한글 세리프 폰트
const notoSerifKr = Noto_Serif_KR({
  variable: "--font-noto-serif-kr",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const theme = await getCurrentTenantTheme();
  const hanok = await isHanokSite();
  const title = hanok ? "오늘의사주 PRO — 달빛 아래, 마음을 묻다" : theme.tagline ? `${theme.siteName} - ${theme.tagline}` : theme.siteName;

  return {
    title,
    description: hanok ? "달빛이 비치는 한옥 사주관에서 무료 명식표와 오늘의 사주, 주제별 운세와 프리미엄 인생 사주를 만나보세요." : theme.metaDescription || undefined,
    keywords: ["사주", "오늘의사주", "사주팔자", "명리학", "타로", "운세", "재물운", "연애운", "궁합"],
    openGraph: {
      title,
      description: hanok ? "달빛 아래 펼쳐 보는 오늘의 운세와 나의 사주 이야기" : theme.metaDescription || undefined,
      url: "https://todaysajupro.com",
      siteName: theme.siteName,
      images: [
        {
          url: hanok ? "https://todaysajupro.com/hanok/garden.webp" : "/og-image.png",
          width: hanok ? 1536 : 1200,
          height: hanok ? 1024 : 630,
          alt: theme.siteName,
        },
      ],
      locale: "ko_KR",
      type: "website",
    },
    verification: {
      google: "2x_x4FX8Dvqut0yda4goUJ_4pWnVAz8Gvb2RPseR4Nk",
      other: {
        "naver-site-verification": "412eec99de5873c071354350515f6e355c1a011c",
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = await getCurrentTenantTheme();
  const hanok = await isHanokSite();

  return (
    <html
      lang="ko"
      data-hanok={hanok || undefined}
      data-theme={theme.mode}
      data-hero-image={theme.characterHeroImageUrl || ""}
      className={`${geistSans.variable} ${geistMono.variable} ${notoSerifKr.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
      <Script src="https://cdn.portone.io/v2/browser-sdk.js" strategy="afterInteractive" />
      <Providers hanok={hanok}>
      <InAppBrowserBanner />
      {children}
      <InstallPrompt />
      <Footer />
      </Providers>
      </body>
    </html>
  );
}
