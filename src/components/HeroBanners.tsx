"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container, SafeImage } from "@/components/ui";
import type { HeroBanner } from "@/features/home";
import styles from "./HeroBanners.module.css";

const ROTATION_MS = 5_000;

interface Frame {
  id: string;
  previous?: string;
  backwards?: boolean;
}

export default function HeroBanners({ banners }: { banners: HeroBanner[] }) {
  const t = useTranslations("home.banners");
  const viewport = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [frame, setFrame] = useState<Frame>({ id: banners[0]?.id });
  const [images, setImages] = useState<Record<string, "ready" | "failed">>({});
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);

  const slides = banners.filter((banner) => images[banner.image] !== "failed");
  const index = Math.max(0, slides.findIndex((slide) => slide.id === frame.id));
  const current = slides[index];
  const next = slides[(index + 1) % slides.length];
  const currentId = current?.id;
  const nextId = next?.id;
  const autoplay = slides.length > 1 && !paused && !hovered && !focused && !touching &&
    images[current.image] === "ready" && images[next.image] === "ready";

  useEffect(() => {
    const element = viewport.current;
    if (!element || !autoplay) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    let visible = true;
    function schedule() {
      window.clearTimeout(timer);
      if (visible && !document.hidden && !motion.matches) {
        timer = window.setTimeout(() => {
          setFrame({ id: nextId, previous: currentId });
        }, ROTATION_MS);
      }
    }

    const observer = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          if (visible === entry.isIntersecting) return;
          visible = entry.isIntersecting;
          schedule();
        })
      : null;
    observer?.observe(element);
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [autoplay, currentId, nextId]);

  if (!current) return null;

  function show(target: number, backwards: boolean) {
    const slide = slides[(target + slides.length) % slides.length];
    if (slide.id !== currentId && images[slide.image] === "ready") {
      setFrame({ id: slide.id, previous: currentId, backwards });
    }
  }

  return (
    <Container as="section" aria-label={t("carousel")} className="pt-4">
      <div
        ref={viewport}
        className="relative isolate aspect-[4/1] overflow-hidden rounded-2xl shadow-md sm:aspect-[5/1] lg:aspect-[6/1]"
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          const back = event.key === "ArrowLeft";
          show(index + (back ? -1 : 1), back);
        }}
      >
        <Link
          href={current.href || "/search"}
          prefetch={false}
          className="absolute inset-0 touch-pan-y touch-pinch-zoom focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          onTouchStart={(event) => {
            const point = event.touches[0];
            touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
            setTouching(true);
          }}
          onTouchCancel={() => {
            touch.current = null;
            setTouching(false);
          }}
          onTouchEnd={(event) => {
            const start = touch.current;
            touch.current = null;
            setTouching(false);
            if (!start || slides.length < 2) return;
            const dx = event.changedTouches[0].clientX - start.x;
            const dy = event.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) < 36 || Math.abs(dx) <= Math.abs(dy)) return;
            event.preventDefault();
            show(index + (dx < 0 ? 1 : -1), dx > 0);
          }}
        >
          {slides.map((slide, i) => {
            const active = slide.id === currentId;
            const previous = slide.id === frame.previous;
            const animation = active
              ? (frame.previous ? styles.enter : "")
              : previous ? styles.leave : "invisible";
            return (
              <SafeImage
                key={slide.id}
                src={slide.image}
                alt={active ? slide.alt || t("heroAlt") : ""}
                aria-hidden={!active}
                fill
                sizes="(min-width: 1400px) 1336px, 100vw"
                preload={i === 0}
                loading={i === 0 ? undefined : "eager"}
                fetchPriority={i === 0 ? undefined : "low"}
                draggable={false}
                className={`object-cover ${animation} ${frame.backwards ? styles.backwards : ""}`}
                onLoad={() => setImages((prev) => ({ ...prev, [slide.image]: "ready" }))}
                onError={() => setImages((prev) => ({ ...prev, [slide.image]: "failed" }))}
              />
            );
          })}
        </Link>
        {slides.length > 1 && (
          <>
            <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 sm:bottom-1">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={t("show", { number: i + 1, total: slides.length, title: slide.alt || t("slideAlt") })}
                  aria-current={i === index ? "true" : undefined}
                  disabled={images[slide.image] !== "ready"}
                  onClick={() => show(i, i < index)}
                  className="flex size-6 cursor-pointer items-end justify-center rounded-full pb-1.5 focus-visible:outline-2 focus-visible:outline-primary sm:size-7 sm:items-center sm:pb-0"
                >
                  <span className={`h-1.5 rounded-full shadow-sm ring-1 ring-white/80 sm:h-2 ${i === index ? "w-5 bg-primary" : "w-1.5 bg-black/50 sm:w-2"}`} />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={t(paused ? "play" : "pause")}
              onClick={() => setPaused((value) => !value)}
              className="absolute right-2 bottom-2 grid size-6 cursor-pointer place-items-center rounded-full bg-white/90 text-neutral-800 shadow-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-primary motion-reduce:hidden sm:right-3 sm:bottom-3 sm:size-8"
            >
              {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
          </>
        )}
      </div>
    </Container>
  );
}
