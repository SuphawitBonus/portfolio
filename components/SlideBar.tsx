"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

export type SlideItem = { id: string; title: string; value: string; label: string };

/** How far (px) a press has to travel before it is a drag and not a click. */
const DRAG = 6;
/** The bar has come to rest when nothing moved for this long (ms). */
const REST = 160;

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

/**
 * The switcher under the screen. It can be slid as well as pressed, and only opens an item once it is let go and comes to rest on it.
 * - Narrow: the names scroll sideways under a fixed highlight, one snapping to the middle (native scrolling).
 * - Wide: every name is visible and the highlight itself is dragged, or moved with two fingers on a touchpad.
 * Which one applies is decided by the CSS: the names either overflow or they do not.
 */
export function SlideBar({
  bar,
  items,
  on,
  auto,
  calm,
  label,
  onChoose,
  onGrab,
}: {
  /** The parent writes the progress of the clip (`--t`) on this element. */
  bar: React.RefObject<HTMLDivElement | null>;
  items: SlideItem[];
  on: number;
  auto: boolean;
  calm: boolean;
  label: string;
  onChoose: (i: number) => void;
  /** The visitor has started to slide. */
  onGrab: () => void;
}) {
  const last = items.length - 1;
  const [aim, setAim] = useState<number | null>(null); // the name under the highlight while it is still moving
  const rail = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const shown = useRef(on);
  const slide = useRef({ active: false, finger: false, pointer: -1, start: 0, dragged: false, x: 0, aim: 0 });

  const scrolls = () => !!rail.current && rail.current.scrollWidth > rail.current.clientWidth + 1;
  const rest = (then: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(then, REST);
  };
  const nearest = () => {
    const el = rail.current;
    if (!el) return shown.current;
    const middle = el.scrollLeft + el.clientWidth / 2;
    const off = (i: number) => Math.abs((tabs.current[i]?.offsetLeft ?? 0) + (tabs.current[i]?.offsetWidth ?? 0) / 2 - middle);
    return items.reduce((best, _, i) => (off(i) < off(best) ? i : best), 0);
  };
  const end = () => {
    clearTimeout(timer.current);
    slide.current.active = false;
    bar.current?.style.removeProperty("--x");
    bar.current?.removeAttribute("data-slide");
    setAim(null);
  };
  const finish = (i: number) => {
    end();
    if (i !== shown.current) onChoose(i);
  };

  // bring the chosen name to the middle, whoever chose it
  useEffect(() => {
    shown.current = on;
    const el = rail.current, tab = tabs.current[on];
    if (el && tab) el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: calm ? "instant" : "smooth" });
  }, [on, calm]);
  useEffect(() => () => clearTimeout(timer.current), []);

  /* ---------- narrow: the names scroll ---------- */

  const settle = () => {
    if (!slide.current.finger) finish(nearest());
  };
  const onTouch = (down: boolean) => {
    if (!scrolls()) return;
    slide.current.finger = down;
    if (down) slide.current.active = true;
    else if (slide.current.active) rest(settle);
  };
  const onScroll = () => {
    if (!slide.current.active) return; // moved by the effect above, not by the visitor
    onGrab();
    setAim(nearest());
    rest(settle);
  };

  /* ---------- wide: the highlight is dragged ---------- */

  const place = (x: number) => {
    const s = slide.current;
    s.x = clamp(x, last);
    bar.current?.style.setProperty("--x", s.x.toFixed(3));
    const i = Math.round(s.x);
    s.aim = i;
    setAim(i);
  };
  const grab = () => {
    slide.current.active = true;
    slide.current.aim = shown.current;
    bar.current?.setAttribute("data-slide", "true");
    onGrab();
  };
  const onPointerDown = (e: React.PointerEvent) => {
    slide.current.dragged = false;
    if (scrolls() || !e.isPrimary || e.button !== 0) return;
    slide.current.pointer = e.pointerId;
    slide.current.start = e.clientX;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = slide.current, el = rail.current;
    if (s.pointer !== e.pointerId || !el) return;
    if (!s.active) {
      if (Math.abs(e.clientX - s.start) < DRAG) return;
      s.dragged = true;
      el.setPointerCapture(e.pointerId);
      grab();
    }
    const r = el.getBoundingClientRect();
    place(((e.clientX - r.left) / r.width) * items.length - 0.5);
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const s = slide.current;
    if (s.pointer !== e.pointerId) return;
    s.pointer = -1;
    if (s.active) finish(e.type === "pointerup" ? s.aim : shown.current);
  };

  const onWheel = useEffectEvent((e: WheelEvent) => {
    const s = slide.current, el = rail.current;
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (!el || !dx || (!e.shiftKey && Math.abs(dx) <= Math.abs(e.deltaY))) return; // up and down keeps scrolling the page
    if (scrolls()) {
      s.active = true;
      return;
    }
    e.preventDefault();
    if (!s.active) {
      grab();
      s.x = shown.current;
    }
    place(s.x + (dx * (e.deltaMode ? 32 : 1) * items.length) / (el.clientWidth * 1.5));
    rest(() => {
      // a small push still moves one step
      const from = shown.current, d = s.x - from;
      finish(Math.round(s.x) === from && Math.abs(d) > 0.12 ? clamp(from + Math.sign(d), last) : Math.round(s.x));
    });
  });
  useEffect(() => {
    const el = rail.current;
    const listen = (e: WheelEvent) => onWheel(e);
    el?.addEventListener("wheel", listen, { passive: false }); // React's own wheel listener cannot stop "swipe to go back"
    return () => el?.removeEventListener("wheel", listen);
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: on + 1, ArrowDown: on + 1, ArrowLeft: on - 1, ArrowUp: on - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + items.length) % items.length;
    onChoose(i);
    tabs.current[i]?.focus({ preventScroll: true });
  };

  const under = aim ?? on;
  return (
    <>
      <div ref={bar} data-auto={auto} className="room-bar" style={{ "--n": items.length, "--on": on } as React.CSSProperties}>
        <div aria-hidden className="room-thumb" />
        <div
          ref={rail}
          role="tablist"
          aria-label={label}
          className="room-rail"
          onKeyDown={onKey}
          onScroll={onScroll}
          onTouchStart={() => onTouch(true)}
          onTouchEnd={() => onTouch(false)}
          onTouchCancel={() => onTouch(false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={(e) => {
            if (slide.current.dragged && e.detail) e.stopPropagation(); // the end of a drag, not a click (keyboard clicks have no detail)
          }}
        >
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
              data-under={i === under}
              onClick={() => {
                end();
                onChoose(i);
              }}
            >
              <span className="block text-sm font-bold sm:text-base">{it.title}</span>
              <span className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-muted">
                <b className="font-semibold text-ink">{it.value}</b> {it.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="room-dots">
        {items.map((it, i) => (
          <span key={it.id} data-under={i === under} />
        ))}
      </div>
    </>
  );
}
