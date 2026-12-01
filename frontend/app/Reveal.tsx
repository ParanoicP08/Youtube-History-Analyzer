"use client";

import { useEffect, useMemo, useState } from "react";

type WrappedProfile = {
  totalVideos: number;
  topGenres: Array<{ name: string; count: number; percentage: number; color: string }>;
  topChannels: Array<{ name: string; count: number }>;
  estimatedWatchTimeStr: string;
  peakActivity: string;
  lateNightPct: number;
  summaryText: string;
};

type Slide =
  | { kind: "count"; big: number; text: string }
  | { kind: "takeover"; text: string; sub: string; color: string }
  | { kind: "stat"; big: string; sub: string }
  | { kind: "finale"; html: string; cta: string };

const SLIDE_MS = 4200;

function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (to <= 0) {
      setValue(0);
      return;
    }
    const startedAt = performance.now();
    const durationMs = 1100;
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / durationMs);
      setValue(Math.round(to * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);

  return <>{value.toLocaleString()}</>;
}

export default function WrappedReveal({
  profile,
  onDone,
}: {
  profile: WrappedProfile;
  onDone: () => void;
}) {
  const slides = useMemo<Slide[]>(() => {
    const topGenre = profile.topGenres[0];
    const topChannel = profile.topChannels[0];
    const list: Slide[] = [{ kind: "count", big: profile.totalVideos, text: "videos watched" }];
    if (topGenre) {
      list.push({
        kind: "takeover",
        text: topGenre.name,
        sub: `${topGenre.percentage}% of everything you watched`,
        color: topGenre.color,
      });
    }
    if (topChannel) {
      list.push({
        kind: "stat",
        big: topChannel.name,
        sub: `your #1 channel — ${topChannel.count} video${topChannel.count === 1 ? "" : "s"}`,
      });
    }
    list.push({ kind: "stat", big: profile.peakActivity, sub: "is when you come alive" });
    list.push({
      kind: "stat",
      big: `${profile.lateNightPct}%`,
      sub: "of your watching happened after 10 PM",
    });
    list.push({ kind: "stat", big: profile.estimatedWatchTimeStr, sub: "estimated watch time" });
    list.push({ kind: "finale", html: profile.summaryText, cta: "See my full dashboard" });
    return list;
  }, [profile]);

  const [index, setIndex] = useState(0);
  const isFinale = slides[index].kind === "finale";

  useEffect(() => {
    if (isFinale) return;
    const timer = setTimeout(() => {
      setIndex((current) => Math.min(current + 1, slides.length - 1));
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, isFinale, slides.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onDone();
        return;
      }
      if (event.key === "ArrowRight" || event.key === " " || event.key === "Enter") {
        if (isFinale) {
          onDone();
        } else {
          setIndex((current) => Math.min(current + 1, slides.length - 1));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFinale, onDone]);

  const handleTap = () => {
    if (isFinale) {
      onDone();
    } else {
      setIndex((current) => Math.min(current + 1, slides.length - 1));
    }
  };

  const slide = slides[index];

  return (
    <div className="fixed inset-0 z-50 select-none" onClick={handleTap}>
      <div
        className="flex h-full w-full flex-col"
        style={{ backgroundColor: slide.kind === "takeover" ? slide.color : "#09090b" }}
      >
        <div className="flex gap-1 px-4 pt-4">
          {slides.map((entry, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i <= index ? "bg-white" : "bg-white/25"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDone();
          }}
          className="absolute right-4 top-3 z-10 rounded-full border border-white/30 px-3 py-1 text-xs font-medium text-white/80 hover:bg-white/10"
        >
          Skip
        </button>

        <div
          key={index}
          className="wrapped-slide flex flex-1 flex-col items-center justify-center px-6 text-center"
        >
          {slide.kind === "count" && (
            <>
              <p className="text-7xl font-extrabold text-white sm:text-8xl">
                <CountUp to={slide.big} />
              </p>
              <p className="mt-4 text-xl font-medium text-zinc-300">{slide.text}</p>
            </>
          )}
          {slide.kind === "takeover" && (
            <>
              <p className="text-sm uppercase tracking-[0.35em] text-white/80">Your top genre</p>
              <p className="mt-4 text-6xl font-extrabold text-white sm:text-7xl">{slide.text}</p>
              <p className="mt-4 text-lg text-white/85">{slide.sub}</p>
            </>
          )}
          {slide.kind === "stat" && (
            <>
              <p className="text-5xl font-extrabold text-white sm:text-6xl">{slide.big}</p>
              <p className="mt-4 text-xl text-zinc-300">{slide.sub}</p>
            </>
          )}
          {slide.kind === "finale" && (
            <>
              <p
                className="max-w-xl text-2xl font-semibold leading-relaxed text-white [&_strong]:text-fuchsia-400"
                dangerouslySetInnerHTML={{ __html: slide.html }}
              />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDone();
                }}
                className="mt-8 rounded-full bg-white px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-zinc-200"
              >
                {slide.cta}
              </button>
            </>
          )}
        </div>

        {!isFinale && (
          <p className="pb-8 text-center text-xs text-white/40">tap anywhere for the next slide</p>
        )}
      </div>
    </div>
  );
}
