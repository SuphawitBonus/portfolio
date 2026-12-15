"use client";

import type { Lang } from "@/lib/i18n";

/**
 * EN ⇄ ไทย switch. A plain link, so it works without JavaScript; with JavaScript it keeps the
 * section the visitor is reading (#work, #skills, …) when changing language.
 */
export function LangSwitch({ href, lang, label, aria }: { href: string; lang: Lang; label: string; aria: string }) {
  return (
    <a
      href={href}
      hrefLang={lang}
      lang={lang}
      aria-label={aria}
      title={aria}
      onClick={(e) => {
        const hash = window.location.hash;
        if (!hash) return;
        e.preventDefault();
        window.location.assign(href + hash);
      }}
      className="grid h-9 min-w-9 place-items-center rounded-full px-2.5 text-sm font-semibold transition-colors hover:bg-chip"
    >
      {label}
    </a>
  );
}
