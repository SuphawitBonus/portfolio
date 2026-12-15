import type { Metadata, Viewport } from "next";
import { RootShell } from "@/components/RootShell";
import "../globals.css";

const description =
  "Suphawit Thammarat: ICT student at Mahidol University building tested full-stack and data projects. Looking for a frontend, full-stack or data internship.";

export const metadata: Metadata = {
  metadataBase: new URL("https://suphawit-portfolio.vercel.app"),
  title: "Suphawit Thammarat · Portfolio",
  description,
  alternates: { canonical: "/", languages: { en: "/", th: "/th" } },
  openGraph: { title: "Suphawit Thammarat · Portfolio", description, type: "website", locale: "en_US" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1124" },
  ],
};

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="en">{children}</RootShell>;
}
