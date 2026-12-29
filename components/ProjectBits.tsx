"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Link = { label: string; href: string };

const RM = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(RM);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(RM).matches,
    () => false,
  );
}

/* ---------- metric card that flips to show how the number was measured ---------- */

/** `ask` contains "{label}", filled in with the metric. Plain strings only: these cross from server to client. */
type MetricText = { ask: string; askShort: string; how: string; noLink: string; back: string };
const METRIC_EN: MetricText = {
  ask: 'How was "{label}" measured?',
  askShort: "How was this measured?",
  how: "How it was measured",
  noLink: "Not publicly linkable",
  back: "Back",
};

export function FlipMetric({
  front,
  label,
  how,
  evidence,
  delay = 0,
  t = METRIC_EN,
}: {
  front: React.ReactNode;
  label: string;
  how: string;
  evidence?: Link;
  delay?: number;
  t?: MetricText;
}) {
  const [flipped, setFlipped] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const backFirstRef = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const moved = useRef(false);

  // Keep keyboard focus on the visible face after flipping.
  useEffect(() => {
    if (!moved.current) return;
    (flipped ? backFirstRef.current : openRef.current)?.focus();
  }, [flipped]);

  const flip = (v: boolean) => {
    moved.current = true;
    setFlipped(v);
  };

  // A plain cell: it sits inside one shared metrics card, so there is no box of its own.
  return (
    <div className="reveal min-w-0" style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      <div className="flip" data-flipped={flipped}>
        <div className="face face-front relative pr-8" inert={flipped}>
          {front}
          <button
            ref={openRef}
            type="button"
            onClick={() => flip(true)}
            aria-label={t.ask.replace("{label}", label)}
            title={t.askShort}
            className="absolute right-0 top-0 grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-chip hover:text-accent"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="8" cy="8" r="6.5" />
              <path d="M8 7.2v4M8 4.8v.01" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="face face-back flex flex-col gap-2.5" inert={!flipped} aria-hidden={!flipped}>
          <p className="text-[13px] font-medium text-muted">{t.how}</p>
          <p className="text-sm leading-relaxed">{how}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            {evidence ? (
              <a
                ref={(el) => {
                  backFirstRef.current = el;
                }}
                href={evidence.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink hover:opacity-90"
              >
                {evidence.label} <span aria-hidden>↗</span>
              </a>
            ) : (
              <span className="text-[13px] text-muted">{t.noLink}</span>
            )}
            <button
              ref={(el) => {
                if (!evidence) backFirstRef.current = el;
              }}
              type="button"
              onClick={() => flip(false)}
              className="rounded-full bg-chip px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--track)]"
            >
              {t.back}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- silent clip that plays only while it is chosen and on screen, with a pause control ---------- */

export function ProjectMedia({
  video,
  image,
  active,
  soon,
  loop,
  onTime,
  onEnd,
  t,
}: {
  video: { webm: string; mp4: string; poster: string };
  image: { src: string; alt: string };
  active: boolean;
  /** The clip that comes next: fetched ahead so the screen is never empty. */
  soon: boolean;
  loop: boolean;
  /** How far the clip is, 0 to 1. */
  onTime: (part: number) => void;
  /** Called at the end when not looping; the clip starts again if this returns false. */
  onEnd: () => boolean;
  t: { play: string; pause: string; hint: string };
}) {
  const ref = useRef<HTMLVideoElement>(null);
  // `playing` mirrors the element's own play/pause events.
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const userPaused = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!active) {
      v.pause();
      if (v.currentTime) v.currentTime = 0; // from the start next time
      return;
    }
    if (reduced) return; // never autoplay; the visitor can press play
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !userPaused.current) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduced, active]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };
  const paused = !playing;

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--track)]">
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover object-left-top"
        poster={video.poster}
        muted
        loop={loop}
        playsInline
        preload={active ? "metadata" : soon ? "auto" : "none"}
        aria-label={image.alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => active && e.currentTarget.duration && onTime(e.currentTarget.currentTime / e.currentTarget.duration)}
        onEnded={(e) => {
          if (active && !onEnd()) e.currentTarget.play().catch(() => {});
        }}
      >
        <source src={video.webm} type="video/webm" />
        <source src={video.mp4} type="video/mp4" />
      </video>

      {/* on wide screens the summary card covers the corner, so the control sits to the right of it */}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 lg:left-[26%]">
        <button
          type="button"
          onClick={toggle}
          aria-label={paused ? t.play : t.pause}
          className="grid h-9 w-9 place-items-center rounded-full bg-[var(--card-solid)]/90 text-ink shadow transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:opacity-80"
        >
          {paused ? (
            <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 2.8v10.4L13 8z" /></svg>
          ) : (
            <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" /></svg>
          )}
        </button>
        {reduced && paused && (
          <span className="pointer-events-none rounded-full bg-[var(--card-solid)]/90 px-2.5 py-1 text-[13px] font-medium shadow">{t.hint}</span>
        )}
      </div>
    </div>
  );
}
