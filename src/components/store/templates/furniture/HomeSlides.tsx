/**
 * Slides da página inicial (secção «Destaque principal» dos templates com secções).
 *
 * - Passam sozinhos a cada 6 s; param com o rato ou o foco em cima, no botão de pausa e
 *   para quem pediu menos movimento no dispositivo.
 * - Setas, pontos e deslizar com o dedo. Só o slide visível é lido e focável.
 * - Todos os slides ocupam a mesma célula: a altura é a do maior e a página não salta.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { withCategoryParam } from "@/lib/store/categoryUrlParam";
import {
  readableTextColor,
  type HeroSlide,
} from "@/lib/store/templates/storeTemplates";

export const SLIDE_INTERVAL_MS = 6000;
const SWIPE_MIN_PX = 40;

const FOCUS =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white";
const CONTROL = `flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70 ${FOCUS}`;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

function SlideLink({
  slide,
  className,
  label,
  children,
}: {
  slide: HeroSlide;
  className: string;
  label?: string | undefined;
  children?: ReactNode;
}) {
  const [params] = useSearchParams();
  if (slide.linkType === "category") {
    return (
      <Link
        to={`?${withCategoryParam(params, slide.linkValue).toString()}`}
        className={className}
        aria-label={label}
      >
        {children}
      </Link>
    );
  }
  return (
    <a
      href={slide.linkType === "url" ? slide.linkValue : "#catalogo"}
      className={className}
      aria-label={label}
    >
      {children}
    </a>
  );
}

function SlideContent({
  slide,
  storeName,
  loadImage,
  first,
}: {
  slide: HeroSlide;
  storeName: string;
  loadImage: boolean;
  first: boolean;
}) {
  const hasLink = slide.linkType !== "none";
  const hasText = !!(slide.title || slide.text);
  const showButton = hasLink && !!slide.buttonLabel;
  return (
    <>
      {slide.imageUrl && loadImage && (
        <picture>
          {slide.mobileImageUrl && (
            <source media="(max-width: 639px)" srcSet={slide.mobileImageUrl} />
          )}
          <img
            src={slide.imageUrl}
            // Com título, a imagem é decorativa; sem título, quem não a vê precisa de um nome.
            alt={
              slide.title ? "" : slide.text || slide.buttonLabel || storeName
            }
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            fetchPriority={first ? "high" : "low"}
            draggable={false}
          />
        </picture>
      )}
      {/* Só escurece quando há texto por cima: uma imagem com texto próprio fica intacta. */}
      {slide.imageUrl && hasText && (
        <div className="absolute inset-0 bg-black/45" aria-hidden="true" />
      )}
      {/* Sem botão, o slide inteiro é a ligação. */}
      {hasLink && !showButton && (
        <SlideLink
          slide={slide}
          label={slide.title || slide.text || "Ver produtos"}
          className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
        />
      )}
      {(hasText || showButton) && (
        <div
          className={`relative flex max-w-2xl flex-col items-start px-6 pb-16 pt-8 sm:px-16 sm:py-14 ${hasText ? "justify-center" : "justify-end"}`}
        >
          {slide.title && (
            <h2 className="text-2xl font-semibold tracking-tight sm:text-4xl">
              {slide.title}
            </h2>
          )}
          {slide.text && (
            <p className="mt-3 text-sm opacity-90 sm:text-base">{slide.text}</p>
          )}
          {showButton && (
            <SlideLink
              slide={slide}
              className={`light mt-6 inline-flex items-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-gray-900 ${FOCUS} focus-visible:ring-offset-2`}
            >
              {slide.buttonLabel}
            </SlideLink>
          )}
        </div>
      )}
    </>
  );
}

export function HomeSlides({
  slides,
  storeName,
  primaryColor,
}: {
  slides: HeroSlide[];
  storeName: string;
  primaryColor?: string | null | undefined;
}) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [held, setHeld] = useState(false);
  // As imagens seguintes só entram depois da primeira página desenhada.
  const [loadRest, setLoadRest] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = Math.min(index, count - 1);

  useEffect(() => setLoadRest(true), []);

  useEffect(() => {
    if (count < 2 || paused || held) return;
    const t = setTimeout(
      () => setIndex((current + 1) % count),
      SLIDE_INTERVAL_MS,
    );
    return () => clearTimeout(t);
  }, [count, paused, held, current]);

  if (count === 0) return null;
  const go = (i: number) => setIndex((i + count) % count);
  const bg = primaryColor || "#1f2937";

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      className="container mx-auto px-4 pt-6"
    >
      <div
        className="relative grid grid-cols-1 overflow-hidden rounded-2xl"
        style={{ backgroundColor: bg }}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
        onBlur={(e) =>
          !e.currentTarget.contains(e.relatedTarget) && setHeld(false)
        }
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const from = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          if (!from || !t || count < 2) return;
          const dx = t.clientX - from.x;
          if (
            Math.abs(dx) < SWIPE_MIN_PX ||
            Math.abs(dx) <= Math.abs(t.clientY - from.y)
          )
            return;
          go(current + (dx < 0 ? 1 : -1));
        }}
      >
        {/* Altura mínima pela proporção das imagens; um texto maior faz crescer todos por igual. */}
        <div
          className="aspect-[4/3] w-full self-start [grid-area:1/1] sm:aspect-[16/5]"
          aria-hidden="true"
        />
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${count}`}
            inert={i !== current}
            style={{
              color: slide.imageUrl ? "#ffffff" : readableTextColor(bg),
            }}
            className={`relative flex min-w-0 transition-opacity duration-500 [grid-area:1/1] motion-reduce:transition-none ${
              i === current ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <SlideContent
              slide={slide}
              storeName={storeName}
              loadImage={i === 0 || loadRest}
              first={i === 0}
            />
          </div>
        ))}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Slide anterior"
              onClick={() => go(current - 1)}
              className={`${CONTROL} absolute left-3 top-1/2 z-20 hidden -translate-y-1/2 sm:flex`}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Slide seguinte"
              onClick={() => go(current + 1)}
              className={`${CONTROL} absolute right-3 top-1/2 z-20 hidden -translate-y-1/2 sm:flex`}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center rounded-full bg-black/50 px-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Ver slide ${i + 1}`}
                  aria-current={i === current ? "true" : undefined}
                  onClick={() => go(i)}
                  className={`flex h-7 w-6 items-center justify-center rounded-full ${FOCUS}`}
                >
                  <span
                    className={`h-2 rounded-full bg-white transition-all ${i === current ? "w-5" : "w-2 opacity-60"}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <button
                type="button"
                aria-label={
                  paused
                    ? "Retomar a passagem automática"
                    : "Parar a passagem automática"
                }
                onClick={() => setPaused((p) => !p)}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${FOCUS}`}
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
