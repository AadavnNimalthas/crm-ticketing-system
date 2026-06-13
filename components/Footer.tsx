import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="ftr">
      <div
        className="glow-accent drift"
        style={{ width: 600, height: 400, bottom: -260, left: "-8%" }}
        aria-hidden="true"
      />
      <div className="wrap" style={{ position: "relative" }}>
        <div className="ftr-grid">
          <div className="ftr-col" style={{ gap: "1.25rem" }}>
            <span
              className="hdr-mark"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem" }}
            >
              <Logo size={56} />
              NIMALTHAS<span>.</span>
            </span>
            <p style={{ fontSize: "0.92rem", maxWidth: "22em" }}>
              Local-first intelligent imaging tools for creators shaping color,
              light, and visual emotion.
            </p>
            <p className="mono label--dim">© 2026 Nimalthas Imaging Enhancers</p>
          </div>

          <div className="ftr-col">
            <span className="label label--dim">Company</span>
            <Link href="/">Nimalthas Imaging Enhancers</Link>
            <Link href="/color-science">Color Science Enhancers</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/account">Account</Link>
          </div>

          <div className="ftr-col">
            <span className="label label--dim">Product</span>
            <Link href="/chroma">Chroma</Link>
            <Link href="/chroma/community">Chroma Community</Link>
            <Link href="/chroma/plus">Chroma Plus</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/demo">Demo</Link>
          </div>

          <div className="ftr-col">
            <span className="label label--dim">Resources</span>
            <Link href="/blog">Blog</Link>
            <Link href="/news">News</Link>
            <Link href="/support">Support</Link>
            <Link href="/legal/privacy">Privacy</Link>
            <Link href="/legal/terms">Terms</Link>
          </div>
        </div>

        <hr className="rule rule--faint" />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            paddingTop: "2rem",
          }}
        >
          <span className="mono label--dim">
            CHROMA BETA 2: IN DEVELOPMENT
          </span>
          <span className="mono label--dim">DESIGNED AS AN INDEX, NOT A MENU</span>
        </div>
      </div>
    </footer>
  );
}
