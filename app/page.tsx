import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import SectionLabel from "@/components/SectionLabel";
import PageHero from "@/components/PageHero";
import SupportHub from "@/components/support/SupportHub";
import { knownIssues } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Get help with Nimalthas apps, beta access, accounts, and product questions. Search the knowledge base or open a ticket.",
};

const statusTone: Record<string, string> = {
  Fixed: "tag--green",
  "In Progress": "tag--accent",
  Investigating: "",
  Monitoring: "",
};

export default function SupportPage() {
  return (
    <>
      <PageHero
        kicker="05 / Support"
        title={
          <>
            Answers first, then a real person.{" "}
            <span style={{ color: "var(--accent)" }}>We read everything.</span>
          </>
        }
        sub="Search the knowledge base for an instant answer. If it doesn't cover your issue, open a ticket tied to your account and we'll follow up. Chroma is in beta, so support is direct and founder-led."
      />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <SupportHub />
        </div>
      </section>

      {/* known issues */}
      <section className="section" style={{ background: "var(--graphite)", borderTop: "1px solid var(--charcoal)" }}>
        <div className="wrap">
          <SectionLabel num="01" text="Known Issues" />
          <Reveal>
            <p className="measure" style={{ margin: "2rem 0 3rem" }}>
              Issues we&apos;re already tracking. If your problem is here, you
              don&apos;t need to open a ticket. Beta 2 is in development with
              fixes and improvements across the pipeline.
            </p>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {knownIssues.map((issue, i) => (
              <Reveal key={issue.ref} delay={i * 0.07}>
                <div className="panel">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "0.9rem" }}>
                    <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
                      {issue.ref} · {issue.product}
                    </span>
                    <span className={`tag ${statusTone[issue.status]}`} style={{ fontSize: "0.56rem" }}>
                      {issue.status}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1.2rem", marginBottom: "0.7rem" }}>{issue.title}</h3>
                  <p style={{ fontSize: "0.93rem", marginBottom: issue.workaround ? "0.9rem" : 0 }}>{issue.summary}</p>
                  {issue.workaround && (
                    <p className="mono" style={{ fontSize: "0.66rem", color: "var(--luma)", letterSpacing: "0.04em" }}>
                      WORKAROUND: {issue.workaround}
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <div className="panel panel--graphite" style={{ marginTop: "3rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem" }}>
              <p className="measure" style={{ fontSize: "0.95rem" }}>
                Prefer email? Reach support, business, or beta inquiries through
                the contact page.
              </p>
              <Link href="/contact" className="tlink">
                Contact options <span className="arrow">→</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
