"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SlideBar } from "@/components/SlideBar";
import { afterIntro } from "@/components/tank/Intro";
import type { Dots, Overlay, Words } from "./dots";

export type LivesText = {
  title: string;
  /** Before the name of the project this belongs to. */
  from: string;
  /** The link in that project which leads here. */
  see: string;
  alt: string;
  switcher: string;
  play: string;
  pause: string;
  scenes: { id: string; tab: string; value: string; label: string; text: string }[];
  note: string;
  links: { label: string; href: string }[];
  credit: string;
  words: Omit<Words, "number">;
};

const CALM = "(prefers-reduced-motion: reduce)";
const never = () => () => {};
/** Each picture stays this long (ms) before the next one, and this long after the visitor last moved the mouse or touched it. */
const STAY = 8000, HOLD = 4000, TICK = 100;
const number = (n: number) => n.toLocaleString("en-US");

/**
 * "One dot, one life": every death in the road-death data is one dot, and the dots regroup into four pictures.
 * The four texts are ordinary HTML; the drawing is loaded only when the panel comes near the screen, and without
 * WebGL the texts stand alone. It plays through once and stops at the map, or as soon as the visitor chooses something.
 */
export function Lives({ text, project }: { text: LivesText; project: { title: string; href: string } }) {
  const [on, setOn] = useState(0);
  const calm = useSyncExternalStore(never, () => window.matchMedia(CALM).matches, () => true);
  const [done, setDone] = useState(false);
  const auto = !calm && !done;
  const [state, setState] = useState<"wait" | "live" | "off">("wait");
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [seen, setSeen] = useState(false);
  const room = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), space = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null), dots = useRef<Dots | null>(null), latest = useRef(on);
  const moved = useRef(-HOLD), at = useRef<{ x: number; y: number } | null>(null), time = useRef(0);
  const last = text.scenes.length - 1;

  useEffect(() => {
    latest.current = on;
    time.current = 0;
    bar.current?.style.setProperty("--t", "0");
    dots.current?.show(on);
  }, [on]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const start = async () => {
      try {
        await afterIntro();
        const { createDots } = await import("./dots");
        if (gone) return;
        dots.current = createDots(el, {
          calm,
          words: { ...text.words, number },
          onOverlay: setOverlay,
          area: () => {
            const b = el.getBoundingClientRect();
            const place = (r: DOMRect) => ({ x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height });
            return { space: place(space.current!.getBoundingClientRect()), text: place(panel.current!.getBoundingClientRect()) };
          },
        });
        dots.current.show(latest.current);
        setState("live");
      } catch {
        setState("off");
      }
    };
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      void start();
    }, { rootMargin: "200px" });
    near.observe(el);
    const lost = () => setState("off");
    el.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      near.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      dots.current?.dispose();
      dots.current = null;
    };
  }, [calm, text]);

  useEffect(() => {
    const el = space.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const running = auto && seen && state === "live";
  useEffect(() => {
    dots.current?.run(running);
    if (!running) return;
    const timer = setInterval(() => {
      const el = document.activeElement;
      const busy = performance.now() - moved.current < HOLD || (!!room.current?.contains(el) && !!el?.matches(":focus-visible:not(.lives-play)"));
      if (bar.current) bar.current.dataset.busy = String(busy);
      if (busy || document.hidden) return;
      time.current += TICK;
      bar.current?.style.setProperty("--t", Math.min(1, time.current / STAY).toFixed(3));
      if (time.current < STAY) return;
      if (latest.current + 1 >= last) setDone(true);
      setOn(Math.min(last, latest.current + 1));
    }, TICK);
    return () => clearInterval(timer);
  }, [running, last]);

  const choose = (i: number) => {
    setOn(i);
    setDone(true);
  };
  const toggle = () => {
    if (done && on === last) setOn(0);
    setDone(!done);
  };

  return (
    <div
      ref={room}
      className="room lives reveal"
      data-state={state}
      onTouchStart={() => (moved.current = performance.now())}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        // scrolling the page under a resting mouse also sends move events, so compare positions
        if (at.current && (at.current.x !== e.clientX || at.current.y !== e.clientY)) moved.current = performance.now();
        at.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerLeave={() => (at.current = null)}
    >
      <div className="lives-stage">
        <div className="lives-picture">
          <canvas ref={canvas} role="img" aria-label={text.alt} />
          <div ref={space} className="lives-space" />
          {state === "live" && overlay && (
            <div key={on} aria-hidden className="lives-overlay">
              {overlay.river && (
                <svg>
                  <path d={overlay.river} />
                </svg>
              )}
              {overlay.labels.map((l, i) => (
                <span key={i} data-align={l.align} data-faint={l.faint} style={{ left: l.x, top: l.y }}>
                  {l.text}
                  {l.note && <b> {l.note}</b>}
                </span>
              ))}
            </div>
          )}
        </div>

        <div ref={panel} className="glass lives-text">
          <p className="text-sm text-muted">
            {text.from}{" "}
            <a href={project.href} className="font-semibold text-accent underline-offset-4 hover:underline">
              {project.title} <span aria-hidden>↑</span>
            </a>
          </p>
          <h2 id="lives-title" className="mt-1.5 text-2xl font-bold leading-snug tracking-tight">{text.title}</h2>
          <div className="lives-scenes">
            {text.scenes.map((s, i) => (
              <div key={s.id} id={s.id} role="tabpanel" aria-labelledby={`${s.id}-tab`} data-on={i === on}>
                <p className="text-4xl font-bold tracking-tight">{s.value}</p>
                <p className="text-sm text-muted">{s.label}</p>
                <p className="mt-3">{s.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-[var(--track)] pt-3 text-[13px] leading-snug text-muted">{text.note}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
            {text.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="text-accent underline-offset-4 hover:underline">
                {l.label} <span aria-hidden>↗</span>
              </a>
            ))}
          </p>
        </div>

        {state === "live" && !calm && (
          <button type="button" onClick={toggle} className="lives-play rounded-full bg-chip px-3.5 py-1.5 text-sm font-semibold hover:bg-track">
            {auto ? text.pause : text.play}
          </button>
        )}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" data-on={state === "live" && on === last} className="lives-credit">
          {text.credit}
        </a>
      </div>

      <SlideBar bar={bar} items={text.scenes.map((s) => ({ id: s.id, title: s.tab, value: s.value, label: s.label }))} on={on} auto={auto} calm={calm} label={text.switcher} onChoose={choose} onGrab={() => setDone(true)} />
    </div>
  );
}
