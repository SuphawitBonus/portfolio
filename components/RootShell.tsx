import { IBM_Plex_Mono, IBM_Plex_Sans_Thai, Plus_Jakarta_Sans } from "next/font/google";
import { MotionObserver } from "@/components/Motion";
import type { Lang } from "@/lib/i18n";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jakarta", display: "swap" });
// Plus Jakarta Sans has no Thai glyphs; Thai text falls through to this (only downloaded when Thai characters appear).
const thai = IBM_Plex_Sans_Thai({ subsets: ["thai"], weight: ["400", "500", "600", "700"], variable: "--font-thai", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

// Marks that scripts run (`js`: the control room shows one project at a time) and turns animations on before first paint, unless the visitor prefers reduced motion.
// If the client bundle never runs (MotionObserver sets __motionReady), it turns them off again so nothing stays hidden.
const motionScript = `(function(){try{var d=document.documentElement;d.classList.add('js');setTimeout(function(){if(!window.__motionReady)d.classList.remove('js')},4000);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion');setTimeout(function(){if(!window.__motionReady)d.classList.remove('motion')},4000)}catch(e){}})();`;

// Applies a theme the visitor picked earlier (ThemeToggle saves it) before first paint, so there is no flash.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}})();`;

// Puts up the opening (components/tank/Intro.tsx) before first paint: once per visit, never over a #section link or with
// reduced motion. If it has not started within 1.5 s (slow network, slow device), the page is shown without it.
const introScript = `(function(){try{var d=document.documentElement;if(!d.classList.contains('motion')||location.hash||sessionStorage.getItem('intro'))return;d.classList.add('intro');setTimeout(function(){if(window.__introOn||!d.classList.contains('intro'))return;d.classList.remove('intro');sessionStorage.setItem('intro','1');dispatchEvent(new Event('introdone'))},1500)}catch(e){}})();`;

/** The <html> document shared by the English (/) and Thai (/th) root layouts. */
export function RootShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${sans.variable} ${thai.variable} ${mono.variable} antialiased`} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- this is the <html> shell rendered only by the two root layouts */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="min-h-screen font-sans text-[16px] leading-relaxed">
        {children}
        <MotionObserver />
      </body>
    </html>
  );
}
