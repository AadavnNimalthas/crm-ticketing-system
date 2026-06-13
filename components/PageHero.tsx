import Reveal from "./Reveal";

const glowMap = {
  accent: "glow-accent",
  chroma: "glow-chroma",
  spectra: "glow-spectra",
  luma: "glow-luma",
} as const;

const labelMap = {
  accent: "label--accent",
  chroma: "label--chroma",
  spectra: "label--spectra",
  luma: "label--luma",
} as const;

export default function PageHero({
  kicker,
  title,
  sub,
  children,
  accent = "accent",
}: {
  kicker: string;
  title: React.ReactNode;
  sub?: string;
  children?: React.ReactNode;
  accent?: keyof typeof glowMap;
}) {
  return (
    <section className="hero hero--sub">
      <div className="sensor-grid" aria-hidden="true" />
      <div
        className={`${glowMap[accent]} drift`}
        style={{ width: 720, height: 520, top: "-12%", right: "-14%" }}
        aria-hidden="true"
      />
      <div className="wrap" style={{ position: "relative" }}>
        <Reveal y={18}>
          <p className={`label ${labelMap[accent]}`} style={{ marginBottom: "2rem" }}>
            {kicker}
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <h1 className="t-hero" style={{ marginBottom: sub ? "2rem" : 0, maxWidth: "11em" }}>
            {title}
          </h1>
        </Reveal>
        {sub && (
          <Reveal delay={0.22}>
            <p className="measure" style={{ fontSize: "1.12rem", color: "var(--mist)" }}>
              {sub}
            </p>
          </Reveal>
        )}
        {children && (
          <Reveal delay={0.32}>
            <div style={{ marginTop: "2.5rem" }}>{children}</div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
