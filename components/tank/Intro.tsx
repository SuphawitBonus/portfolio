"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    /** Set once the opening has really started; until then the script in RootShell may call it off. */
    __introOn?: boolean;
  }
}

/** Resolves when no opening is playing, so the tank in the card does not start loading underneath it. */
export const afterIntro = () =>
  document.documentElement.classList.contains("intro") ? new Promise<void>((done) => window.addEventListener("introdone", () => done(), { once: true })) : Promise.resolve();

/** Latest moment, in ms after the page was requested, at which the opening may still begin by itself. */
const LATEST = 2200;

const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

/**
 * Full-window opening. The script in RootShell decides before the first paint whether to show it (first page of a
 * visit, no #section in the address, no reduced motion) and gives up if it is not ready in time.
 * Any key, tap or scroll skips it. The page underneath is complete the whole time.
 */
export function Intro({ skip }: { skip: string }) {
  const box = useRef<HTMLDivElement>(null), name = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement, on = root.classList;
    let stop: (() => void) | null = null, run = 0;

    const finish = (quick: boolean) => {
      if (!on.contains("intro")) return;
      run++;
      try {
        sessionStorage.setItem("intro", "1");
      } catch {
        /* storage blocked: it may play again on the next page */
      }
      if (quick) on.add("intro-out");
      on.remove("intro", "intro-open");
      const end = stop, mine = run;
      stop = null;
      window.setTimeout(() => {
        end?.();
        if (mine !== run) return;
        on.remove("intro-out", "intro-on");
        name.current?.replaceChildren();
        box.current?.querySelector("canvas")?.remove();
        window.dispatchEvent(new Event("introdone")); // only now, or building the tank would hold up the fade
      }, quick ? 220 : 0);
    };

    const play = async (asked: boolean) => {
      const mine = ++run;
      try {
        const { playIntro } = await import("./opening");
        const title = document.getElementById("hero-title"), host = name.current;
        if (mine !== run || !on.contains("intro") || !title || !host || !box.current) return;
        window.__introOn = true;
        on.add("introd"); // the real name stands still from here on, so the copy can land exactly on it
        const r = title.getBoundingClientRect(), copy = title.cloneNode(true) as HTMLElement;
        copy.removeAttribute("id");
        Object.assign(copy.style, { position: "absolute", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
        const lines = [...copy.querySelectorAll<HTMLElement>(".line")], [one, two] = [...title.querySelectorAll(".line")].map((l) => l.getBoundingClientRect());
        lines.forEach((l) => (l.style.clipPath = "inset(0 100% 0 0)"));
        host.replaceChildren(copy);
        const canvas = document.createElement("canvas"); // a new one each time: a closed WebGL canvas cannot be reused
        box.current.querySelector("canvas")?.remove();
        box.current.prepend(canvas);
        stop = playIntro(canvas, {
          night: isDark(),
          lines: [(one.top + one.bottom) / 2, (two.top + two.bottom) / 2],
          name: (shown, surface) => {
            lines.forEach((l, i) => (l.style.clipPath = `inset(-20% ${Math.max(0, r.right - shown[i])}px -20% 0)`));
            copy.style.clipPath = `inset(${Math.max(-20, surface - r.top)}px -20px -20px -20px)`; // above the water the page's own name shows
          },
          onStart: () => (asked || performance.now() < LATEST ? on.add("intro-on") : finish(true)), // a slow device goes straight to the page
          onOpen: () => on.add("intro-open"),
          onEnd: () => finish(false),
        });
      } catch {
        finish(true); // no WebGL: straight to the page
      }
    };

    const skipNow = () => finish(true);
    const replay = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      on.add("intro");
      void play(true);
    };
    const width = window.innerWidth, resized = () => window.innerWidth !== width && finish(true);
    const events = ["pointerdown", "wheel", "touchmove", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, skipNow, { passive: true }));
    window.addEventListener("resize", resized);
    window.addEventListener("playintro", replay);
    if (on.contains("intro")) void play(false);
    return () => {
      run++;
      events.forEach((e) => window.removeEventListener(e, skipNow));
      window.removeEventListener("resize", resized);
      window.removeEventListener("playintro", replay);
      stop?.();
    };
  }, []);

  return (
    <div ref={box} className="opening">
      <div ref={name} aria-hidden />
      <button type="button" className="opening-skip">{skip}</button>
    </div>
  );
}
