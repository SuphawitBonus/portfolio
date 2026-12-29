"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pickProject } from "@/components/ControlRoom";
import { CAST } from "./cast";
import { afterIntro } from "./Intro";
import type { TankHandle } from "./scene";

export type TankItem = { id: string; tab: string; value: string; label: string; tagline: string; live: { label: string; href: string } };
export type TankText = { title: string; hint: string; alt: string; read: string; play: string; pause: string; replay: string };

const CALM = "(prefers-reduced-motion: reduce)";
const DARK = "(prefers-color-scheme: dark)";
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : window.matchMedia(DARK).matches;
};
const never = () => () => {};

/**
 * Betta tank where each fish stands for one project. The text beside it is ordinary HTML and works
 * without the tank; three.js is downloaded only when the card comes near the screen. Until then, without WebGL,
 * or with reduced motion (until the visitor presses play), a still picture is shown.
 */
export function Tank({ items, text }: { items: TankItem[]; text: TankText }) {
  const canvas = useRef<HTMLCanvasElement>(null), tank = useRef<TankHandle | null>(null);
  const [selected, setSelected] = useState(0);
  const calm = useSyncExternalStore(never, () => window.matchMedia(CALM).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !calm;
  const [state, setState] = useState<"still" | "live" | "off">("still");
  const live = useRef({ playing, selected });

  useEffect(() => {
    live.current = { playing, selected };
    tank.current?.setPlaying(playing);
  }, [playing, selected]);
  useEffect(() => tank.current?.select(selected), [selected]);

  const ids = items.map((i) => i.id).join(" ");
  /** Chosen by the visitor: the control room further down opens the same project. */
  const pick = (i: number) => {
    setSelected(i);
    pickProject(items[i].id);
  };
  const wanted = !calm || choice === true;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !wanted) return;
    let gone = false;
    const start = async () => {
      try {
        await afterIntro();
        const { createTank } = await import("./scene");
        if (gone) return;
        tank.current = createTank(el, { cast: ids.split(" ").map((id) => CAST[id]), night: isDark(), playing: live.current.playing, onSelect: (i) => { setSelected(i); pickProject(ids.split(" ")[i]); }, onReady: () => setState("live") });
        tank.current.select(live.current.selected);
      } catch {
        setState("off"); // no WebGL: keep the still picture
      }
    };
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      void start();
    }, { rootMargin: "200px" });
    near.observe(el);
    const theme = () => tank.current?.setNight(isDark());
    const mq = window.matchMedia(DARK);
    window.addEventListener("themechange", theme);
    mq.addEventListener("change", theme);
    return () => {
      gone = true;
      near.disconnect();
      window.removeEventListener("themechange", theme);
      mq.removeEventListener("change", theme);
      tank.current?.dispose();
      tank.current = null;
    };
  }, [wanted, ids]);

  const item = items[selected];
  return (
    <div className="grid gap-2 lg:grid-cols-12">
      <div className="tank-stage relative aspect-[4/3] overflow-hidden rounded-[1.1rem] lg:col-span-8" data-live={state === "live"}>
        <canvas ref={canvas} role="img" aria-label={text.alt} className="tank-canvas" />
        {state !== "off" && (
          <button type="button" onClick={() => setChoice(!playing)} className="absolute bottom-3 left-3 rounded-full bg-card-solid px-3.5 py-1.5 text-sm font-semibold shadow-sm transition-colors hover:bg-chip">
            {playing ? text.pause : text.play}
          </button>
        )}
        {state === "live" && (
          <button type="button" onClick={() => window.dispatchEvent(new Event("playintro"))} className="replay absolute bottom-3 right-3 rounded-full bg-card-solid px-3.5 py-1.5 text-sm font-semibold shadow-sm transition-colors hover:bg-chip">
            {text.replay}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-6 p-4 sm:p-6 lg:col-span-4">
        <div>
          <h2 id="tank-title" className="text-2xl font-bold leading-snug tracking-tight">{text.title}</h2>
          <p className="mt-2 text-sm text-muted">{text.hint}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="tank-title">
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              aria-pressed={i === selected}
              onClick={() => pick(i)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${i === selected ? "bg-accent text-accent-ink" : "bg-chip hover:bg-track"}`}
            >
              <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-[2px] ring-1 ring-black/20" style={{ background: CAST[it.id].fin }} />
              {it.tab}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="lg:mt-auto">
          <p className="text-4xl font-bold tracking-tight">{item.value}</p>
          <p className="text-sm text-muted">{item.label}</p>
          <p className="mt-4 min-h-[3.5em] text-lg font-medium leading-snug">{item.tagline}</p>
        </div>
        <p className="flex flex-wrap gap-2">
          <a href={`#${item.id}`} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90">
            {text.read} <span aria-hidden className="nudge nudge-down">↓</span>
          </a>
          <a href={item.live.href} target="_blank" rel="noopener noreferrer" className="rounded-full bg-chip px-4 py-2 text-sm font-semibold transition-colors hover:bg-track">
            {item.live.label} <span aria-hidden className="nudge">↗</span>
          </a>
        </p>
      </div>
    </div>
  );
}
