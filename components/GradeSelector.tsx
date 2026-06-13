"use client";

import { useState } from "react";

/* Conceptual grade selector: abstract CSS "frames", no stock imagery. */

const grades = [
  {
    name: "Neutral Film",
    id: "NF-01",
    bg: "linear-gradient(160deg, #2b2e34 0%, #585b60 38%, #8a867c 55%, #3c3e44 78%, #1d2026 100%)",
    chip: "#8a867c",
  },
  {
    name: "Amber Hour",
    id: "AH-04",
    bg: "linear-gradient(160deg, #1a1410 0%, #4d361f 36%, #c08a3e 55%, #5e3d22 76%, #140f0c 100%)",
    chip: "#c08a3e",
  },
  {
    name: "Coastal Teal",
    id: "CT-02",
    bg: "linear-gradient(160deg, #0c1418 0%, #1d3a42 38%, #4f8b94 56%, #1f3d44 76%, #0a1014 100%)",
    chip: "#4f8b94",
  },
  {
    name: "Night Signal",
    id: "NS-07",
    bg: "linear-gradient(160deg, #0a0a12 0%, #1d1c33 40%, #4a3f6b 58%, #211d38 78%, #07070d 100%)",
    chip: "#4a3f6b",
  },
];

export default function GradeSelector() {
  const [active, setActive] = useState(1);
  const grade = grades[active];

  return (
    <div className="panel panel--graphite" style={{ padding: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.2rem" }}>
        <span className="label label--chroma">Color styles</span>
        <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
          {grade.id} · APPLIED
        </span>
      </div>

      <div
        style={{
          aspectRatio: "16 / 9",
          background: grade.bg,
          border: "1px solid var(--charcoal)",
          position: "relative",
          transition: "background 0.7s cubic-bezier(0.22,1,0.36,1)",
          marginBottom: "1.2rem",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: "8%", border: "1px solid rgba(244,241,234,0.12)" }} />
        <span
          style={{
            position: "absolute",
            bottom: "0.7rem",
            left: "0.8rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.6rem",
            letterSpacing: "0.2em",
            color: "rgba(244,241,234,0.6)",
          }}
        >
          PREVIEW · {grade.name.toUpperCase()}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.6rem" }}>
        {grades.map((g, i) => (
          <button
            key={g.id}
            onClick={() => setActive(i)}
            aria-pressed={i === active}
            style={{
              background: i === active ? "var(--carbon)" : "transparent",
              border: `1px solid ${i === active ? "var(--chroma)" : "var(--charcoal)"}`,
              color: i === active ? "var(--porcelain)" : "var(--mist)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.62rem",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              padding: "0.7rem 0.5rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              justifyContent: "center",
              transition: "all 0.3s cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                background: g.chip,
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            {g.name}
          </button>
        ))}
      </div>
    </div>
  );
}
