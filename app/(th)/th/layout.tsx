import type { Metadata, Viewport } from "next";
import { RootShell } from "@/components/RootShell";
import "../../globals.css";

const description =
  "Suphawit Thammarat นักศึกษา ICT มหาวิทยาลัยมหิดล ที่สร้างโปรเจกต์ full-stack และ data ที่ผ่านการทดสอบ กำลังหาที่ฝึกงานสาย frontend, full-stack หรือ data";

export const metadata: Metadata = {
  metadataBase: new URL("https://suphawit-portfolio.vercel.app"),
  title: "Suphawit Thammarat · พอร์ตโฟลิโอ",
  description,
  alternates: { canonical: "/th", languages: { en: "/", th: "/th" } },
  openGraph: { title: "Suphawit Thammarat · พอร์ตโฟลิโอ", description, type: "website", locale: "th_TH" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1124" },
  ],
};

export default function ThaiLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="th">{children}</RootShell>;
}
