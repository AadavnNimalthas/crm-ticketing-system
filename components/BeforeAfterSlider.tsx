"use client";

import { useCallback, useRef, useState } from "react";

/* Abstract cinematic "image" rendered in CSS, no stock photography.
   Left: flat ungraded scene. Right: the same scene with a Chroma grade. */

const flat = {
  background:
    "linear-gradient(165deg, #383c42 0%, #4a4e54 30%, #5c5f64 48%, #45484e 64%, #303338 100%)",
  filter: "saturate(0.45) contrast(0.82) brightness(1.02)",
};

const graded = {
  background:
    "linear-gradient(165deg, #1a1f2b 0%, #3d3327 26%, #b07b35 48%, #5a3f2a 66%, #121722 100%)",
  filter: "saturate(1.05) contrast(1.08)",
};

export default function BeforeAfterSlider() {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(52);

  const update = useCallback((clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(96, Math.max(4, pct)));
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      update(e.clientX);
    },
    [update]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (e.buttons !== 1) return;
      update(e.clientX);
    },
    [update]
  );

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") setPos((p) => Math.max(4, p - 4));
    if (e.key === "ArrowRight") setPos((p) => Math.min(96, p + 4));
  }, []);

  return (
    <div
      ref={ref}
      className="ba"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
      role="slider"
      aria-label="Before and after comparison. Drag to reveal the graded image."
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      tabIndex={0}
    >
      {/* graded (after) full layer */}
      <div className="ba-layer" style={graded}>
        <FrameDetail amber />
      </div>
      {/* flat (before) clipped layer */}
      <div
        className="ba-layer"
        style={{ ...flat, clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <FrameDetail />
      </div>

      <div className="ba-divider" style={{ left: `${pos}%` }}>
        <div className="ba-handle" aria-hidden="true">
          ◂▸
        </div>
      </div>

      <span className="ba-tag" style={{ left: "0.9rem" }}>
        RAW · Flat
      </span>
      <span className="ba-tag" style={{ right: "0.9rem", color: "var(--chroma)" }}>
        Chroma · Smart Grade
      </span>
    </div>
  );
}

function FrameDetail({ amber = false }: { amber?: boolean }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* horizon + light source suggestion */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "48%",
          height: 1,
          background: amber ? "rgba(244,241,234,0.28)" : "rgba(244,241,234,0.14)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: "34%",
          aspectRatio: "1",
          borderRadius: "50%",
          left: "56%",
          top: "18%",
          background: amber
            ? "radial-gradient(circle, rgba(244,225,180,0.55), transparent 70%)"
            : "radial-gradient(circle, rgba(220,220,220,0.25), transparent 70%)",
          filter: "blur(8px)",
        }}
      />
      {/* frame guides */}
      <div
        style={{
          position: "absolute",
          inset: "7%",
          border: "1px solid rgba(244,241,234,0.12)",
        }}
      />
      <span
        style={{
          position: "absolute",
          top: "0.9rem",
          left: "0.9rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.6rem",
          letterSpacing: "0.2em",
          color: "rgba(244,241,234,0.55)",
        }}
      >
        FRAME 0114 · 3:2
      </span>
    </div>
  );
}
