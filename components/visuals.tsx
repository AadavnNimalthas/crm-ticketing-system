"use client";

/* Animated SVG instruments: the visual language of Nimalthas.
   Waveforms, histograms, clipping curves, and the ecosystem map. */

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";

const draw = (delay = 0, duration = 2.2) => ({
  initial: { pathLength: 0, opacity: 0 },
  whileInView: { pathLength: 1, opacity: 1 },
  viewport: { once: true, margin: "-15% 0px" },
  transition: { duration, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/* ---- RGB channel waveform ---- */
export function ColorWave({ height = 180 }: { height?: number }) {
  const reduce = useReducedMotion();
  const channels = [
    {
      d: "M0,120 C80,60 140,140 220,90 C300,40 360,110 440,80 C520,50 580,120 660,70 C720,35 760,90 800,60",
      color: "#d85a4a",
      delay: 0,
    },
    {
      d: "M0,140 C90,100 150,150 230,110 C310,70 380,130 460,100 C540,70 600,140 680,100 C740,70 770,110 800,90",
      color: "#4e8f6a",
      delay: 0.25,
    },
    {
      d: "M0,100 C70,150 160,80 240,130 C320,170 400,90 480,130 C560,165 640,95 700,125 C750,150 780,110 800,130",
      color: "#65d6e8",
      delay: 0.5,
    },
  ];

  return (
    <svg
      viewBox="0 0 800 200"
      style={{ width: "100%", height, display: "block" }}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      {[40, 80, 120, 160].map((y) => (
        <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#232831" strokeWidth="0.5" strokeDasharray="2 6" />
      ))}
      {channels.map((c) =>
        reduce ? (
          <path key={c.color} d={c.d} fill="none" stroke={c.color} strokeWidth="1.4" opacity="0.8" />
        ) : (
          <motion.path
            key={c.color}
            d={c.d}
            fill="none"
            stroke={c.color}
            strokeWidth="1.4"
            opacity="0.8"
            {...draw(c.delay, 2.4)}
          />
        )
      )}
    </svg>
  );
}

/* ---- histogram ---- */
export function Histogram({ accent = "#8a63ff" }: { accent?: string }) {
  const reduce = useReducedMotion();
  const bars = [
    8, 14, 22, 34, 48, 62, 78, 88, 96, 90, 80, 84, 92, 86, 72, 60, 52, 58, 66,
    58, 46, 38, 30, 24, 20, 26, 34, 28, 18, 12, 8, 5,
  ];

  return (
    <svg viewBox="0 0 320 110" style={{ width: "100%", display: "block" }} aria-hidden="true">
      {bars.map((h, i) =>
        reduce ? (
          <rect key={i} x={i * 10 + 1} y={104 - h} width="6" height={h} fill={i > 26 ? "#d85a4a" : accent} opacity={i > 26 ? 0.85 : 0.55} />
        ) : (
          <motion.rect
            key={i}
            x={i * 10 + 1}
            width="6"
            fill={i > 26 ? "#d85a4a" : accent}
            opacity={i > 26 ? 0.85 : 0.55}
            initial={{ height: 0, y: 104 }}
            whileInView={{ height: h, y: 104 - h }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.9, delay: 0.3 + i * 0.022, ease: [0.22, 1, 0.36, 1] }}
          />
        )
      )}
      <line x1="0" y1="105" x2="320" y2="105" stroke="#232831" />
      <line x1="271" y1="0" x2="271" y2="105" stroke="#d85a4a" strokeWidth="0.6" strokeDasharray="3 3" opacity="0.7" />
    </svg>
  );
}

/* ---- anti-clipper curve: red clipping line rolling off into Chroma violet ---- */
export function AntiClipperCurve() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 400 220" style={{ width: "100%", display: "block" }} aria-hidden="true">
      <defs>
        <linearGradient id="acg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8a63ff" />
          <stop offset="78%" stopColor="#8a63ff" />
          <stop offset="100%" stopColor="#c9b8ff" />
        </linearGradient>
      </defs>
      {/* ceiling */}
      <line x1="0" y1="30" x2="400" y2="30" stroke="#d85a4a" strokeWidth="0.8" strokeDasharray="4 4" opacity="0.8" />
      <text x="8" y="22" fill="#d85a4a" fontSize="9" fontFamily="monospace" letterSpacing="2">
        CLIP CEILING
      </text>
      {/* clipped signal */}
      {reduce ? (
        <path d="M0,200 C90,170 150,80 210,30 L300,30 L400,30" fill="none" stroke="#d85a4a" strokeWidth="1.3" opacity="0.55" />
      ) : (
        <motion.path
          d="M0,200 C90,170 150,80 210,30 L300,30 L400,30"
          fill="none"
          stroke="#d85a4a"
          strokeWidth="1.3"
          opacity="0.55"
          {...draw(0, 1.8)}
        />
      )}
      {/* protected signal rolls off */}
      {reduce ? (
        <path d="M0,200 C90,172 150,95 220,58 C290,38 350,44 400,48" fill="none" stroke="url(#acg)" strokeWidth="2" />
      ) : (
        <motion.path
          d="M0,200 C90,172 150,95 220,58 C290,38 350,44 400,48"
          fill="none"
          stroke="url(#acg)"
          strokeWidth="2"
          {...draw(0.5, 2.2)}
        />
      )}
      <text x="252" y="80" fill="#9a7dff" fontSize="9" fontFamily="monospace" letterSpacing="2">
        PROTECTED ROLL-OFF
      </text>
      <line x1="0" y1="210" x2="400" y2="210" stroke="#232831" />
    </svg>
  );
}

/* ---- RAW frame mockup ---- */
export function RawFrame() {
  return (
    <div
      className="panel panel--graphite frame-corners"
      style={{ padding: "1.4rem", fontFamily: "var(--font-mono)" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "1rem",
          fontSize: "0.62rem",
          letterSpacing: "0.18em",
          color: "var(--mist)",
        }}
      >
        <span style={{ color: "var(--chroma)" }}>RAW · DNG</span>
        <span>UNPROCESSED</span>
      </div>
      <div
        style={{
          aspectRatio: "3 / 2",
          background:
            "linear-gradient(140deg, #1c2026 0%, #2a2f37 38%, #3a3f47 62%, #20242b 100%)",
          border: "1px solid var(--charcoal)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div className="sensor-grid" style={{ backgroundSize: "26px 26px", maskImage: "none", WebkitMaskImage: "none", opacity: 0.8 }} />
        <div
          style={{
            position: "absolute",
            inset: "12%",
            border: "1px dashed rgba(167,173,184,0.25)",
          }}
        />
        <span
          style={{
            position: "absolute",
            bottom: "0.6rem",
            left: "0.7rem",
            fontSize: "0.58rem",
            letterSpacing: "0.2em",
            color: "rgba(167,173,184,0.6)",
          }}
        >
          SENSOR DATA · 14 BIT
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.45rem",
          marginTop: "1rem",
        }}
      >
        {["ISO 200", "f/2.0", "1/250", "5600K", "+0.0 EV", "RAW"].map((t) => (
          <span key={t} className="tag" style={{ fontSize: "0.58rem" }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---- minimal refined-controls panel (workflow / UI refinements) ---- */
export function GradePanel() {
  const reduce = useReducedMotion();
  const sliders = [
    { name: "EXPOSURE", v: 62, c: "#d6d2c8" },
    { name: "CONTRAST", v: 48, c: "#d6d2c8" },
    { name: "TEMP", v: 70, c: "#d8a24a" },
    { name: "TINT", v: 38, c: "#d6d2c8" },
    { name: "SATURATION", v: 55, c: "#d6d2c8" },
  ];
  return (
    <div className="panel panel--graphite" style={{ padding: "1.6rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "1.4rem",
        }}
      >
        <span className="label label--chroma">Smart Grade</span>
        <span className="label label--dim">v2.0</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.05rem" }}>
        {sliders.map((s, i) => (
          <div key={s.name}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "0.4rem",
              }}
            >
              <span className="mono" style={{ fontSize: "0.6rem", letterSpacing: "0.2em", color: "var(--mist)" }}>
                {s.name}
              </span>
              <span className="mono" style={{ fontSize: "0.6rem", color: "var(--silver)" }}>
                {s.v}
              </span>
            </div>
            <div style={{ height: 2, background: "var(--charcoal)", position: "relative" }}>
              {reduce ? (
                <div style={{ position: "absolute", inset: 0, width: `${s.v}%`, background: s.c }} />
              ) : (
                <motion.div
                  style={{ position: "absolute", top: 0, bottom: 0, left: 0, background: s.c }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${s.v}%` }}
                  viewport={{ once: true, margin: "-10% 0px" }}
                  transition={{ duration: 1.1, delay: 0.2 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- Studio Hub ecosystem diagram ---- */
const nodes = [
  { name: "CHROMA", x: 400, y: 70, color: "#8a63ff", active: true, sub: "ACTIVE · BETA" },
  { name: "SPECTRA", x: 690, y: 230, color: "#4ec9ff", active: false, sub: "FUTURE" },
  { name: "LUMA", x: 110, y: 230, color: "#f3b33e", active: false, sub: "FUTURE" },
  { name: "STUDIO PRO", x: 400, y: 390, color: "#d6d2c8", active: false, sub: "FUTURE" },
];

export function EcosystemDiagram() {
  const reduce = useReducedMotion();
  const cx = 400;
  const cy = 230;

  return (
    <svg
      viewBox="0 0 800 460"
      style={{ width: "100%", display: "block" }}
      role="img"
      aria-label="Studio Hub ecosystem diagram: Studio Hub at the center connected to Chroma (active), Spectra, Luma, and Studio Pro (future)."
    >
      <defs>
        <radialGradient id="hubGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(200,224,78,0.18)" />
          <stop offset="100%" stopColor="rgba(200,224,78,0)" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r="150" fill="url(#hubGlow)" />

      {nodes.map((n, i) => {
        const stroke = n.active ? n.color : "#232831";
        const path = `M${cx},${cy} L${n.x},${n.y}`;
        return reduce ? (
          <path key={n.name} d={path} stroke={stroke} strokeWidth={n.active ? 1.4 : 1} fill="none" strokeDasharray={n.active ? "none" : "4 5"} opacity={n.active ? 0.9 : 0.7} />
        ) : (
          <motion.path
            key={n.name}
            d={path}
            stroke={stroke}
            strokeWidth={n.active ? 1.4 : 1}
            fill="none"
            strokeDasharray={n.active ? undefined : "4 5"}
            opacity={n.active ? 0.9 : 0.7}
            {...draw(0.4 + i * 0.25, 1.6)}
          />
        );
      })}

      {/* travelling pulse on the active line */}
      {!reduce && (
        <motion.circle
          r="3.5"
          fill="#8a63ff"
          initial={{ cx, cy, opacity: 0 }}
          animate={{ cx: [cx, 400], cy: [cy, 70], opacity: [0, 1, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut", delay: 2 }}
        />
      )}

      {/* hub */}
      <g>
        <rect x={cx - 86} y={cy - 34} width="172" height="68" fill="#15181d" stroke="#c8e04e" strokeWidth="1" />
        <rect x={cx - 86} y={cy - 34} width="172" height="68" fill="none" stroke="rgba(200,224,78,0.25)" strokeWidth="6" opacity="0.25" />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#f4f1ea" fontSize="14" fontFamily="monospace" letterSpacing="3">
          STUDIO HUB
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill="#a7adb8" fontSize="8" fontFamily="monospace" letterSpacing="2">
          ACCESS · UPDATES · ACCOUNT
        </text>
      </g>

      {/* satellite nodes */}
      {nodes.map((n) => (
        <g key={n.name} opacity={n.active ? 1 : 0.66}>
          <circle cx={n.x} cy={n.y} r="5" fill={n.active ? n.color : "#0b0d10"} stroke={n.color} strokeWidth="1" />
          {n.active && <circle cx={n.x} cy={n.y} r="11" fill="none" stroke={n.color} strokeWidth="0.6" opacity="0.5" />}
          <text x={n.x} y={n.y - 18} textAnchor="middle" fill={n.active ? n.color : "#a7adb8"} fontSize="11" fontFamily="monospace" letterSpacing="3">
            {n.name}
          </text>
          <text x={n.x} y={n.y + 26} textAnchor="middle" fill="#5d646f" fontSize="7.5" fontFamily="monospace" letterSpacing="2">
            {n.sub}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---- floating Chroma module used in the home hero ---- */
export function ChromaModule() {
  const reduce = useReducedMotion();
  const inner = (
    <Link
      href="/chroma"
      className="panel panel--hover frame-corners"
      style={{
        display: "block",
        background: "rgba(21,24,29,0.82)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        padding: "1.6rem",
        width: "min(340px, 100%)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.1rem" }}>
        <span className="label label--chroma">
          <span className="dot dot--chroma dot--pulse" style={{ marginRight: "0.55rem" }} />
          Beta 2: In development
        </span>
      </div>
      <h2 style={{ fontSize: "2rem", letterSpacing: "0.18em", fontFamily: "var(--font-mono)", fontWeight: 400, marginBottom: "1rem" }}>
        CHROMA
      </h2>
      <Histogram />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.1rem" }}>
        <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
          SMART GRADE · RAW · ANTI-CLIP
        </span>
        <span className="arrow" style={{ color: "var(--chroma)" }}>
          →
        </span>
      </div>
    </Link>
  );

  if (reduce) return inner;

  return (
    <motion.div
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
    >
      {inner}
    </motion.div>
  );
}

/* ---- Spectra: super-resolution reconstruction grid ---- */
export function UpscaleGrid() {
  const reduce = useReducedMotion();

  return (
    <svg viewBox="0 0 400 240" style={{ width: "100%", display: "block" }} aria-hidden="true">
      {/* left: degraded source */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = (i % 3) * 56 + 8;
        const y = Math.floor(i / 3) * 56 + 32;
        const tone = [0.16, 0.26, 0.2, 0.3, 0.22, 0.14, 0.24, 0.18, 0.28][i];
        return (
          <rect key={`c${i}`} x={x} y={y} width="52" height="52" fill={`rgba(167,173,184,${tone})`} />
        );
      })}
      {/* right: reconstructed grid */}
      {Array.from({ length: 36 }).map((_, i) => {
        const x = 232 + (i % 6) * 27;
        const y = 32 + Math.floor(i / 6) * 27;
        const tone = 0.12 + ((i * 37) % 23) / 60;
        const el = (
          <rect
            key={`f${i}`}
            x={x}
            y={y}
            width="25"
            height="25"
            fill={`rgba(78,201,255,${(tone * 0.9).toFixed(2)})`}
          />
        );
        if (reduce) return el;
        return (
          <motion.rect
            key={`f${i}`}
            x={x}
            y={y}
            width="25"
            height="25"
            fill={`rgba(78,201,255,${(tone * 0.9).toFixed(2)})`}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.5, delay: 0.5 + (i % 6) * 0.07 + Math.floor(i / 6) * 0.05 }}
          />
        );
      })}
      {/* reconstruction beam */}
      {reduce ? (
        <path d="M172,118 L226,118" stroke="#4ec9ff" strokeWidth="1.6" fill="none" />
      ) : (
        <motion.path d="M172,118 L226,118" stroke="#4ec9ff" strokeWidth="1.6" fill="none" {...draw(0.2, 0.9)} />
      )}
      <path d="M218,112 L226,118 L218,124" stroke="#4ec9ff" strokeWidth="1.6" fill="none" />
      <text x="8" y="20" fill="#a7adb8" fontSize="9" fontFamily="monospace" letterSpacing="2">
        SOURCE · DEGRADED
      </text>
      <text x="232" y="20" fill="#4ec9ff" fontSize="9" fontFamily="monospace" letterSpacing="2">
        RECONSTRUCTED · REAL DETAIL
      </text>
      <text x="8" y="232" fill="#5d646f" fontSize="8" fontFamily="monospace" letterSpacing="2">
        REALISM OVER SHARPNESS. NO INVENTED TEXTURE.
      </text>
    </svg>
  );
}

/* ---- Luma: depth-aware relight: light source moving across a scene ---- */
export function RelightCurve() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 400 240" style={{ width: "100%", display: "block" }} aria-hidden="true">
      <defs>
        <radialGradient id="lumaSrc" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(243,179,62,0.9)" />
          <stop offset="100%" stopColor="rgba(243,179,62,0)" />
        </radialGradient>
      </defs>
      {/* depth planes */}
      {[
        { d: "M0,200 L120,140 L400,140 L400,200 Z", o: 0.22 },
        { d: "M40,200 L150,160 L400,160 L400,200 Z", o: 0.14 },
        { d: "M0,200 L400,200 L400,240 L0,240 Z", o: 0.3 },
      ].map((p, i) => (
        <path key={i} d={p.d} fill={`rgba(35,40,49,${p.o + 0.4})`} stroke="#232831" strokeWidth="0.6" />
      ))}
      {/* moving light source */}
      {reduce ? (
        <circle cx="200" cy="70" r="46" fill="url(#lumaSrc)" />
      ) : (
        <motion.circle
          r="46"
          fill="url(#lumaSrc)"
          initial={{ cx: 110, cy: 80 }}
          animate={{ cx: [110, 290, 110], cy: [80, 60, 80] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {reduce ? (
        <circle cx="200" cy="70" r="5" fill="#f3b33e" />
      ) : (
        <motion.circle
          r="5"
          fill="#f3b33e"
          initial={{ cx: 110, cy: 80 }}
          animate={{ cx: [110, 290, 110], cy: [80, 60, 80] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {/* falloff curve */}
      {reduce ? (
        <path d="M20,210 C90,205 140,170 200,120 C260,170 310,205 380,210" fill="none" stroke="#f3b33e" strokeWidth="1.4" opacity="0.8" />
      ) : (
        <motion.path
          d="M20,210 C90,205 140,170 200,120 C260,170 310,205 380,210"
          fill="none"
          stroke="#f3b33e"
          strokeWidth="1.4"
          opacity="0.8"
          {...draw(0.3, 2)}
        />
      )}
      <text x="8" y="20" fill="#f3b33e" fontSize="9" fontFamily="monospace" letterSpacing="2">
        DEPTH-AWARE RELIGHT
      </text>
      <text x="8" y="232" fill="#5d646f" fontSize="8" fontFamily="monospace" letterSpacing="2">
        LIGHT AS A 3D PROBLEM, NOT A BRIGHTNESS SLIDER
      </text>
    </svg>
  );
}
