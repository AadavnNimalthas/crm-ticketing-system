import type { Metadata } from "next";
import { Suspense } from "react";
import Reveal from "@/components/Reveal";
import AccountGate from "@/components/auth/AccountGate";

export const metadata: Metadata = {
  title: "Account",
  description:
    "Your Nimalthas account: sign in for support, beta access, and future Chroma services. Creative files stay on your device.",
};

export default function AccountPage() {
  return (
    <>
      <section className="hero hero--sub" style={{ minHeight: "38svh" }}>
        <div className="sensor-grid" aria-hidden="true" />
        <div
          className="glow-accent drift"
          style={{ width: 640, height: 480, top: "-18%", right: "-12%" }}
          aria-hidden="true"
        />
        <div className="wrap" style={{ position: "relative" }}>
          <Reveal y={16}>
            <p className="label label--accent" style={{ marginBottom: "1.75rem" }}>
              Account · Nimalthas ID
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="t-h2" style={{ maxWidth: "16em" }}>
              One account for support, beta access, and what comes next.
            </h1>
          </Reveal>
        </div>
      </section>

      <section className="section" style={{ paddingTop: "3rem" }}>
        <div className="wrap">
          <Suspense fallback={null}>
            <AccountGate />
          </Suspense>
        </div>
      </section>
    </>
  );
}
