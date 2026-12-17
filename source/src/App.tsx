import * as React from "react";
import { Maximize, Minimize, RotateCcw } from "lucide-react";

import { GlyphBackground } from "@/components/ui/backgrounds-glyph";
import {
  WATERLINE_RATIO,
  WaterRipples,
  WukangScene,
  type RippleSpec,
} from "@/components/WukangScene";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

type Phase = "idle" | "revealing" | "art";

const MOBILE_QUERY = "(max-width: 639px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const REVEAL_DURATION = 3100;
const REVEAL_DURATION_REDUCED = 120;

const Scene = React.memo(WukangScene);

const initialWidth = () =>
  typeof window === "undefined" ? 1440 : window.innerWidth;
const initialHeight = () =>
  typeof window === "undefined" ? 900 : window.innerHeight;

const buttonClass =
  "final-control pointer-events-auto grid size-10 place-items-center rounded-full border border-[#8a583a]/20 bg-[#fff8f0]/45 text-[#6c4631] backdrop-blur-sm transition-colors duration-300 hover:bg-[#fff8f0]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8a583a]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6e6d5] sm:size-11";

const stopPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
  event.stopPropagation();
};

export default function App() {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const reduce = useMediaQuery(REDUCED_MOTION_QUERY);

  const [phase, setPhase] = React.useState<Phase>("idle");
  const phaseRef = React.useRef<Phase>("idle");
  const [showArt, setShowArt] = React.useState(false);
  const [cycle, setCycle] = React.useState(0);
  const [origin, setOrigin] = React.useState(() => ({
    x: initialWidth() * 0.5,
    y: initialHeight() * 0.56,
  }));
  const [ripples, setRipples] = React.useState<RippleSpec[]>([]);
  const [waterY, setWaterY] = React.useState(() =>
    Math.round(initialHeight() * WATERLINE_RATIO),
  );
  const [fullscreenSupported, setFullscreenSupported] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const pointerRef = React.useRef<{
    id: number;
    x: number;
    y: number;
    t: number;
  } | null>(null);
  const rippleIdRef = React.useRef(1);
  const rippleTimersRef = React.useRef<number[]>([]);

  const changePhase = React.useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const enter = React.useCallback(
    (x: number, y: number) => {
      if (phaseRef.current !== "idle") return;
      setOrigin({ x, y });
      setShowArt(true);
      changePhase("revealing");
    },
    [changePhase],
  );

  const clearRippleTimers = React.useCallback(() => {
    for (const timer of rippleTimersRef.current) window.clearTimeout(timer);
    rippleTimersRef.current = [];
  }, []);

  const reset = React.useCallback(() => {
    clearRippleTimers();
    pointerRef.current = null;
    setRipples([]);
    setShowArt(false);
    changePhase("idle");
    setCycle((value) => value + 1);
  }, [changePhase, clearRippleTimers]);

  const toggleFullscreen = React.useCallback(async () => {
    if (
      typeof document === "undefined" ||
      !document.fullscreenEnabled ||
      typeof document.documentElement.requestFullscreen !== "function"
    ) {
      return;
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* Fullscreen can be refused inside embedded previews. */
    }
  }, []);

  const spawnRipple = React.useCallback(
    (x: number, y: number) => {
      if (reduce) return;
      const height = window.innerHeight;
      if (y <= waterY + 4 || y > height + 1) return;
      const depth = Math.min(
        1,
        Math.max(0.04, (y - waterY) / Math.max(1, height - waterY)),
      );
      const id = rippleIdRef.current++;
      setRipples((previous) => [
        ...previous.slice(-11),
        { id, x, y, depth },
      ]);
      const timer = window.setTimeout(() => {
        setRipples((previous) => previous.filter((item) => item.id !== id));
        rippleTimersRef.current = rippleTimersRef.current.filter(
          (pending) => pending !== timer,
        );
      }, 2800);
      rippleTimersRef.current.push(timer);
    },
    [reduce, waterY],
  );

  const handleWaterline = React.useCallback((value: number) => {
    setWaterY(value);
  }, []);

  React.useEffect(() => {
    if (phase !== "revealing") return;
    const timer = window.setTimeout(
      () => changePhase("art"),
      reduce ? REVEAL_DURATION_REDUCED : REVEAL_DURATION,
    );
    return () => window.clearTimeout(timer);
  }, [changePhase, phase, reduce]);

  React.useEffect(() => {
    const syncFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    setFullscreenSupported(
      Boolean(
        document.fullscreenEnabled &&
          typeof document.documentElement.requestFullscreen === "function",
      ),
    );
    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  React.useEffect(
    () => () => {
      for (const timer of rippleTimersRef.current) window.clearTimeout(timer);
      rippleTimersRef.current = [];
    },
    [],
  );

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey)
        return;
      const target = event.target;
      const interactive =
        target instanceof Element
          ? target.closest(
              "button, a, input, textarea, select, [contenteditable='true']",
            )
          : null;
      if (interactive && (event.key === "Enter" || event.key === " ")) return;

      if (event.key === "Enter" || event.key === " ") {
        if (phaseRef.current === "idle") {
          event.preventDefault();
          enter(window.innerWidth / 2, window.innerHeight * 0.56);
        }
        return;
      }
      if (event.key === "r" || event.key === "R") {
        if (phaseRef.current === "art") reset();
        return;
      }
      if (event.key === "f" || event.key === "F") {
        if (phaseRef.current === "art") void toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enter, reset, toggleFullscreen]);

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (phaseRef.current === "idle") {
      enter(event.clientX, event.clientY);
      return;
    }
    if (phaseRef.current !== "art") return;
    pointerRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      t: performance.now(),
    };
    spawnRipple(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    if (phaseRef.current !== "art") return;
    const now = performance.now();
    const distance = Math.hypot(
      event.clientX - pointer.x,
      event.clientY - pointer.y,
    );
    if (distance < 36 || now - pointer.t < 130) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.t = now;
    spawnRipple(event.clientX, event.clientY);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    if (pointerRef.current?.id === event.pointerId) pointerRef.current = null;
  };

  const glyphRest = reduce ? 0.14 : 0;
  const glyphHaze = reduce ? 0.34 : isMobile ? 0.28 : 0.23;

  return (
    <main
      className={cn("stage", reduce && "reduced")}
      data-mode={phase}
      style={
        {
          "--ox": `${origin.x}px`,
          "--oy": `${origin.y}px`,
        } as React.CSSProperties
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={() => {
        pointerRef.current = null;
      }}
    >
      {/* The line drawing, revealed through an iris that opens from the touch. */}
      {showArt ? (
        <div className="reveal-mask absolute inset-0 z-0" data-on="true">
          <Scene onWaterlineChange={handleWaterline} />
          <WaterRipples ripples={ripples} />
        </div>
      ) : null}

      {/* The opening field of living type. */}
      {phase !== "art" ? (
        <div
          className="glyph-curtain absolute inset-0 z-10 overflow-hidden bg-[#f6e9d9]"
          data-leaving={phase !== "idle"}
        >
          <GlyphBackground
            key={cycle}
            className="absolute inset-0 text-[#8b5c3d]"
            glowColor="#bd875a"
            shapeColor="#9a6642"
            fontSize={isMobile ? 11 : 10}
            rest={glyphRest}
            haze={glyphHaze}
            hoverInk={0.4}
            interactive={!reduce}
          />
          <div className="glyph-veil pointer-events-none absolute inset-0" />
        </div>
      ) : null}

      <div className="vignette pointer-events-none absolute inset-0 z-[15]" />

      {/* Invitation, present only while still inside the glyph field. */}
      {phase !== "art" ? (
        <section
          className="stage-intro pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
          data-hidden={phase !== "idle"}
          aria-hidden={phase !== "idle"}
        >
          <div className="intro-aura pointer-events-none absolute inset-0" />
          <div className="relative z-[1] flex flex-col items-center">
            <h1
              className="intro-rise wukang-title font-sans text-[clamp(3.3rem,14vw,10.5rem)] font-medium leading-[0.88] tracking-[0.16em] text-[#4a2b1b] [text-indent:0.16em]"
              style={{ animationDelay: "0.15s" }}
            >
              WUKANG
            </h1>
            <p
              className="intro-rise font-song mt-[clamp(1.2rem,3vh,2.2rem)] text-[clamp(1.1rem,3vw,2rem)] font-light tracking-[0.55em] text-[#5d3b29] [text-indent:0.55em]"
              style={{ animationDelay: "0.34s" }}
            >
              武康大楼
            </p>
            <div
              className="intro-rise mt-[clamp(0.9rem,2vh,1.4rem)] flex items-center gap-4 text-[#8d6247]"
              style={{ animationDelay: "0.48s" }}
            >
              <span className="h-px w-10 bg-current opacity-30" />
              <span className="font-sans text-[0.58rem] font-medium uppercase tracking-[0.42em] [text-indent:0.42em] opacity-80">
                Shanghai
              </span>
              <span className="h-px w-10 bg-current opacity-30" />
            </div>
            <p
              className="intro-rise font-song mt-[clamp(1.1rem,2.6vh,1.8rem)] text-[clamp(0.82rem,1.5vw,1rem)] font-light tracking-[0.28em] text-[#76503a] [text-indent:0.28em]"
              style={{ animationDelay: "0.6s" }}
            >
              让一万个字符，落成一座船形的楼
            </p>
          </div>

          <div
            className="intro-rise absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-6"
            style={{
              animationDelay: "1s",
              paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))",
            }}
          >
            <span
              className="relative grid size-11 place-items-center"
              aria-hidden="true"
            >
              <span className="absolute size-8 rounded-full border border-[#8d6247]/20" />
              <span className="hint-ring absolute size-8 rounded-full border border-[#8d6247]/50" />
              <span className="size-[3px] rounded-full bg-[#8d6247]/80" />
            </span>
            <p className="font-song text-[0.72rem] font-light tracking-[0.4em] text-[#7f563e] [text-indent:0.4em]">
              轻触屏幕 · 入画武康
            </p>
          </div>
        </section>
      ) : null}

      {/* Editorial overlay: only after the drawing has settled. */}
      {showArt ? (
        <section
          className="stage-final pointer-events-none absolute inset-0 z-30 text-[#5d3a27]"
          data-visible={phase === "art"}
          aria-hidden={phase !== "art"}
        >
          <div className="absolute inset-3 border border-[#8a583a]/15 sm:inset-5" />

          <header
            className="final-rise absolute inset-x-3 top-3 flex items-start justify-between gap-4 px-4 sm:inset-x-5 sm:top-5 sm:px-7"
            style={{
              paddingTop: "max(1.15rem, env(safe-area-inset-top))",
              animationDelay: "0.25s",
            }}
          >
            <span className="font-sans text-[0.55rem] font-semibold uppercase tracking-[0.46em] text-[#5d3a27]/85 sm:text-[0.62rem]">
              Wukang Mansion
            </span>
            <div className="flex items-start gap-4 sm:gap-6">
              <div className="hidden text-right font-sans text-[0.55rem] font-medium uppercase leading-[1.75] tracking-[0.24em] text-[#704933]/70 md:block">
                <p>N° 02 / 2026</p>
                <p>31.2048° N — 121.4377° E</p>
              </div>
              <div className="flex items-center gap-2">
                {fullscreenSupported ? (
                  <button
                    type="button"
                    className={buttonClass}
                    aria-label={isFullscreen ? "退出全屏" : "进入全屏"}
                    title={isFullscreen ? "退出全屏" : "进入全屏 (F)"}
                    onPointerDown={stopPointer}
                    onClick={() => void toggleFullscreen()}
                  >
                    {isFullscreen ? (
                      <Minimize aria-hidden="true" size={18} strokeWidth={1.4} />
                    ) : (
                      <Maximize aria-hidden="true" size={18} strokeWidth={1.4} />
                    )}
                  </button>
                ) : null}
                <button
                  type="button"
                  className={buttonClass}
                  aria-label="重新入画"
                  title="重新入画 (R)"
                  onPointerDown={stopPointer}
                  onClick={reset}
                >
                  <RotateCcw aria-hidden="true" size={17} strokeWidth={1.4} />
                </button>
              </div>
            </div>
          </header>

          <div
            className="final-rise absolute bottom-3 left-3 hidden items-end gap-5 px-5 sm:bottom-5 sm:left-5 sm:flex sm:px-7"
            style={{
              paddingBottom: "max(1.6rem, env(safe-area-inset-bottom))",
              animationDelay: "0.5s",
            }}
          >
            <p
              className="font-song select-none text-[2.7rem] font-light leading-[0.98] tracking-[0.06em] text-[#5a3724]/90"
              aria-label="武康"
            >
              <span className="block" aria-hidden="true">
                武
              </span>
              <span className="block" aria-hidden="true">
                康
              </span>
            </p>
            <div className="pb-1">
              <p className="font-sans text-[0.52rem] font-semibold uppercase tracking-[0.44em] text-[#6f4731]/70">
                A Ship of the City
              </p>
              <p className="font-song mt-2 text-[0.76rem] font-light tracking-[0.26em] text-[#76503a]/75">
                街角 · 流动的建筑
              </p>
              <span className="mt-4 block h-px w-24 bg-[#8a583a]/20" />
            </div>
          </div>

          {!reduce ? (
            <div
              className="final-rise absolute bottom-3 right-3 px-4 text-right sm:bottom-5 sm:right-5 sm:px-7"
              style={{
                paddingBottom: "max(1.6rem, env(safe-area-inset-bottom))",
                animationDelay: "0.65s",
              }}
            >
              <p className="font-sans text-[0.52rem] font-semibold uppercase tracking-[0.42em] text-[#6f4731]/70">
                Tap the Water
              </p>
              <p className="font-song mt-2 text-[0.72rem] font-light tracking-[0.26em] text-[#76503a]/75">
                轻触水面 · 泛起涟漪
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="grain pointer-events-none absolute inset-0 z-40" />
    </main>
  );
}
