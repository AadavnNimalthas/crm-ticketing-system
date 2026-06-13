import Link from "next/link";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <section className="hero" style={{ minHeight: "80svh", justifyContent: "center" }}>
      <div className="sensor-grid" aria-hidden="true" />
      <div
        className="glow-accent drift"
        style={{ width: 640, height: 480, top: "10%", right: "-12%" }}
        aria-hidden="true"
      />
      <div className="wrap" style={{ position: "relative", textAlign: "center" }}>
        <p className="label label--accent" style={{ marginBottom: "1.5rem" }}>
          Error · 404
        </p>
        <h1 className="t-hero" style={{ marginBottom: "1.5rem" }}>
          This frame is out of range.
        </h1>
        <p className="measure" style={{ margin: "0 auto 2.5rem" }}>
          The page you&apos;re looking for doesn&apos;t exist, or it hasn&apos;t
          been released yet. Let&apos;s get you back to something in focus.
        </p>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn--primary">
            Back to Home <span className="arrow">→</span>
          </Link>
          <Link href="/chroma" className="btn btn--ghost">
            Explore Chroma
          </Link>
        </div>
      </div>
    </section>
  );
}
