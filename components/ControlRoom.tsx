"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ProjectMedia } from "@/components/ProjectBits";

export type RoomItem = {
  id: string;
  title: string;
  /** One figure shown under the title in the switcher, so every project says something before it is opened. */
  value: string;
  label: string;
  video: { webm: string; mp4: string; poster: string };
  image: { src: string; alt: string };
  summary: React.ReactNode;
  figures: React.ReactNode;
  details: React.ReactNode;
};
export type RoomText = { switcher: string; open: string; close: string };
type MediaText = { play: string; pause: string; hint: string };

const CALM = "(prefers-reduced-motion: reduce)";
const never = () => () => {};
/** Stay on a project this long (ms) after the visitor last moved the mouse or touched the room. */
const HOLD = 4000;

/** Lets another part of the page (the betta tank) choose a project without scrolling to it. */
export const pickProject = (id: string) => window.dispatchEvent(new CustomEvent("pickproject", { detail: id }));

/**
 * All projects on one screen: a monitor with the clip, two glass cards, and a switcher that always shows every project.
 * Every project is in the HTML. They are only stacked on top of each other while <html class="js"> is set (see RootShell),
 * so without scripts they appear one after another. Links to #project-id open that project.
 *
 * Until the visitor chooses something, each clip that ends brings up the next project, once round and back to the first.
 * Pausing the clip or scrolling away pauses that too; with reduced motion it never starts.
 */
export function ControlRoom({ items, text, media }: { items: RoomItem[]; text: RoomText; media: MediaText }) {
  const [on, setOn] = useState(0);
  const [open, setOpen] = useState(false);
  const calm = useSyncExternalStore(never, () => window.matchMedia(CALM).matches, () => true);
  const [done, setDone] = useState(false);
  const auto = !calm && !done;
  const [playing, setPlaying] = useState(false); // the first clip has started, so the next one is worth fetching
  const rail = useRef<HTMLDivElement>(null);
  const moved = useRef(-HOLD), at = useRef<{ x: number; y: number } | null>(null);
  const room = useRef<HTMLDivElement>(null), details = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const ids = items.map((i) => i.id).join(" ");
  useEffect(() => {
    const list = ids.split(" ");
    const show = (id: string) => {
      const i = list.indexOf(id);
      if (i < 0) return;
      setOn(i);
      setDone(true);
    };
    const fromHash = () => show(location.hash.slice(1));
    const fromEvent = (e: Event) => show((e as CustomEvent<string>).detail);
    // a link to the project already in the address does not fire hashchange
    const fromLink = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a")?.getAttribute("href");
      if (href?.startsWith("#")) show(href.slice(1));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("pickproject", fromEvent);
    document.addEventListener("click", fromLink);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("pickproject", fromEvent);
      document.removeEventListener("click", fromLink);
    };
  }, [ids]);

  const choose = (i: number, focus = false) => {
    const n = (i + items.length) % items.length;
    setOn(n);
    setDone(true);
    history.replaceState(history.state, "", `#${items[n].id}`); // the address can be shared; the page does not move
    if (focus) tabs.current[n]?.focus();
  };

  /** True while the visitor is busy in the room: the mouse has just moved (not merely rested on it), a finger has just touched it, or the keyboard is in it. */
  const busy = () => {
    const el = document.activeElement;
    return performance.now() - moved.current < HOLD || (!!room.current?.contains(el) && !!el?.matches(":focus-visible:not(.room-play)"));
  };

  // the line over the chosen tab fills with the clip
  const onTime = (part: number) => {
    if (!playing) setPlaying(true);
    rail.current?.style.setProperty("--t", part.toFixed(3));
    if (rail.current) rail.current.dataset.busy = String(busy());
  };
  /** Returns false when the clip should play again instead. */
  const onEnd = () => {
    if (!auto || busy() || document.hidden) return false;
    rail.current?.style.setProperty("--t", "0");
    if (on === items.length - 1) setDone(true);
    setOn((on + 1) % items.length);
    return true;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: on + 1, ArrowDown: on + 1, ArrowLeft: on - 1, ArrowUp: on - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(to, true);
  };

  // the monitor turns a little towards the pointer
  const lean = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !room.current) return;
    // scrolling the page under a resting mouse also sends move events, so compare positions
    if (at.current && (at.current.x !== e.clientX || at.current.y !== e.clientY)) moved.current = performance.now();
    at.current = { x: e.clientX, y: e.clientY };
    const r = room.current.getBoundingClientRect();
    room.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    room.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  const toggle = () => {
    setOpen(!open);
    setDone(true);
    if (!open) requestAnimationFrame(() => requestAnimationFrame(() => details.current?.scrollIntoView({ block: "nearest" })));
  };

  return (
    <>
      <div ref={room} className="room reveal" onPointerMove={lean} onPointerLeave={() => (at.current = null)}>
        <div
          className="room-stage"
          onTouchStart={(e) => {
            touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            moved.current = performance.now();
          }}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy)) choose(on + (dx < 0 ? 1 : -1));
          }}
        >
          {items.map((it, i) => (
            <div key={it.id} id={it.id} role="tabpanel" aria-labelledby={`${it.id}-tab`} data-on={i === on} className="scene">
              <div aria-hidden className="scene-light" style={{ backgroundImage: `url(${it.video.poster})` }} />
              <div className="scene-screen">
                <div className="monitor">
                  <ProjectMedia video={it.video} image={it.image} active={i === on} soon={auto && playing && i === on + 1} loop={!auto} onTime={onTime} onEnd={onEnd} t={media} />
                </div>
              </div>
              <div className="glass scene-summary">
                {it.summary}
                <button type="button" onClick={toggle} aria-expanded={open} aria-controls={`${it.id}-details`} className="room-more mt-4 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                  {open ? text.close : text.open} <span aria-hidden>{open ? "↑" : "↓"}</span>
                </button>
              </div>
              <div className="glass scene-figures">{it.figures}</div>
            </div>
          ))}
        </div>

        <div ref={rail} data-auto={auto} role="tablist" aria-label={text.switcher} onKeyDown={onKey} className="room-rail">
          {items.map((it, i) => (
            <button
              key={it.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${it.id}-tab`}
              type="button"
              role="tab"
              aria-selected={i === on}
              aria-controls={it.id}
              tabIndex={i === on ? 0 : -1}
              onClick={() => choose(i)}
            >
              <span className="block text-sm font-bold sm:text-base">{it.title}</span>
              <span className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-muted">
                <b className="font-semibold text-ink">{it.value}</b> {it.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div ref={details} className="scroll-mb-6">
        {items.map((it, i) => (
          <div key={it.id} id={`${it.id}-details`} data-on={open && i === on} className="card room-details mt-4 p-6 sm:p-8">
            {it.details}
          </div>
        ))}
      </div>
    </>
  );
}
