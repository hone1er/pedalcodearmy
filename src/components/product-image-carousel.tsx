"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

const Model3dViewer = dynamic(
  () => import("@/components/model-3d-viewer").then((mod) => mod.Model3dViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-ink">
        <Loader2
          className="h-7 w-7 animate-spin text-amber"
          aria-hidden="true"
        />
        <span className="sr-only">Loading 3D viewer…</span>
      </div>
    ),
  },
);

export type CarouselMedia =
  | { type: "image"; src: string; alt?: string }
  | { type: "video"; src: string; poster?: string }
  | { type: "embed"; src: string; provider?: "instagram" }
  | {
      type: "model3d";
      src: string;
      poster?: string;
      usdzSrc?: string;
      alt?: string;
    };

interface ProductImageCarouselProps {
  media: CarouselMedia[];
  alt: string;
  isPriorityCard?: boolean;
}

const CARD_IMAGE_SIZES =
  "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw";
const SWIPE_THRESHOLD_PX = 40;

function mediaKindLabel(item: CarouselMedia): string {
  switch (item.type) {
    case "image":
      return "photo";
    case "video":
      return "video";
    case "model3d":
      return "3D model";
    default:
      return "reel";
  }
}

export function ProductImageCarousel({
  media,
  alt,
  isPriorityCard = false,
}: ProductImageCarouselProps) {
  const [index, setIndex] = useState(0);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const count = media.length;
  const activeIndex = count > 0 ? Math.min(index, count - 1) : 0;

  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === activeIndex) {
        void video.play().catch(() => {
          // Autoplay rejected — user can press play
        });
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [activeIndex]);

  if (count === 0) return null;

  const goPrev = () => setIndex((i) => (i - 1 + count) % count);
  const goNext = () => setIndex((i) => (i + 1) % count);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (count < 2 || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.target instanceof HTMLVideoElement) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLVideoElement) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current =
      touch && event.touches.length === 1
        ? { x: touch.clientX, y: touch.clientY }
        : null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch || count < 2) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (
      Math.abs(dx) < SWIPE_THRESHOLD_PX ||
      Math.abs(dx) < Math.abs(dy) * 1.2
    )
      return;
    if (dx < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const activeItem = media[activeIndex];

  return (
    <div
      className="relative aspect-square w-full overflow-hidden bg-ink outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${alt} media`}
      tabIndex={count > 1 ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartRef.current = null;
      }}
    >
      {media.map((item, i) => {
        const isActive = i === activeIndex;
        const baseClass = `absolute inset-0 transition-[opacity,visibility] duration-200 ${
          isActive
            ? "visible z-10 opacity-100"
            : "pointer-events-none invisible z-0 opacity-0"
        }`;
        const slideProps = {
          className: baseClass,
          role: "group" as const,
          "aria-roledescription": "slide",
          "aria-label": `${i + 1} of ${count}`,
          "aria-hidden": !isActive,
        };

        if (item.type === "image") {
          return (
            <div key={`${item.src}-${i}`} {...slideProps}>
              <Image
                src={item.src}
                alt={item.alt ?? `${alt} (${i + 1} of ${count})`}
                fill
                sizes={CARD_IMAGE_SIZES}
                className="object-cover"
                priority={isPriorityCard && i === 0}
              />
            </div>
          );
        }

        if (item.type === "video") {
          return (
            <div key={`${item.src}-${i}`} {...slideProps}>
              <video
                ref={(el) => {
                  videoRefs.current[i] = el;
                }}
                src={item.src}
                poster={item.poster}
                preload="none"
                muted
                playsInline
                loop
                autoPlay={i === 0}
                controls
                tabIndex={isActive ? 0 : -1}
                className="h-full w-full object-cover"
                aria-label={`${alt} video (${i + 1} of ${count})`}
              />
            </div>
          );
        }

        if (item.type === "model3d") {
          return (
            <div key={`${item.src}-${i}`} {...slideProps}>
              <Model3dViewer
                src={item.src}
                poster={item.poster}
                usdzSrc={item.usdzSrc}
                alt={item.alt ?? `${alt} 3D model`}
                active={isActive}
              />
            </div>
          );
        }

        return (
          <div
            key={`${item.src}-${i}`}
            {...slideProps}
            className={`${baseClass} flex items-center justify-center bg-ink`}
          >
            {isActive && (
              <iframe
                src={item.src}
                title={`${alt} reel (${i + 1} of ${count})`}
                allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
                sandbox="allow-scripts allow-same-origin"
                allowFullScreen
                scrolling="no"
                className="h-full w-full border-0"
                loading="lazy"
              />
            )}
          </div>
        );
      })}

      {count > 1 && (
        <>
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {activeItem
              ? `Showing ${mediaKindLabel(activeItem)} ${activeIndex + 1} of ${count}`
              : ""}
          </div>

          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous media"
            className="absolute left-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[2px] border border-ink bg-cream/95 text-ink transition-colors hover:bg-amber"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next media"
            className="absolute right-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[2px] border border-ink bg-cream/95 text-ink transition-colors hover:bg-amber"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center rounded-[2px] border border-ink bg-cream/95 px-1">
            {media.map((item, i) => {
              const isActive = i === activeIndex;
              const label = `Show ${mediaKindLabel(item)} ${i + 1} of ${count}`;
              return (
                <button
                  key={`${item.src}-${i}`}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={label}
                  aria-current={isActive ? "true" : undefined}
                  className="flex h-6 min-w-6 items-center justify-center px-0.5"
                >
                  {item.type === "model3d" ? (
                    <span
                      aria-hidden="true"
                      className={`rounded-[1px] border border-ink px-1 py-0.5 font-mono text-[10px] font-bold uppercase leading-none ${
                        isActive
                          ? "bg-ink text-amber"
                          : "bg-amber text-ink"
                      }`}
                    >
                      3D
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`block h-2 w-2 rounded-[1px] border border-ink transition-colors ${
                        isActive ? "bg-rust" : "bg-cream"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
