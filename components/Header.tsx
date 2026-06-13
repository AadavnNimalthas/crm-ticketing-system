"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { navLinks } from "@/lib/content";
import Logo from "./Logo";
import AuthControl from "./auth/AuthControl";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // escape to close, lock scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const toggle = useCallback(() => setOpen((v) => !v), []);

  return (
    <>
      <header className={`hdr ${scrolled && !open ? "hdr--scrolled" : ""}`}>
        <Link
          href="/"
          className="hdr-mark"
          aria-label="Nimalthas, home"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem" }}
        >
          <Logo size={88} />
          NIMALTHAS<span>.</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "clamp(1rem, 2.5vw, 2.25rem)" }}>
        <AuthControl />
        <button
          ref={toggleRef}
          className="hdr-toggle"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="index-menu"
          aria-label={open ? "Close index" : "Open index"}
        >
          <span className="word">{open ? "Close" : "01 / Index"}</span>
          <span className="glyph" aria-hidden="true" />
        </button>
        </div>
      </header>

      <nav
        id="index-menu"
        className={`menu ${open ? "menu--open" : ""}`}
        aria-hidden={!open}
        aria-label="Site index"
      >
        <div className="menu-inner">
          <ul className="menu-list">
            {navLinks.map((link, i) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname.startsWith(link.href + "/");
              return (
              <li
                key={link.href}
                className={`menu-item ${active ? "menu-item--active" : ""}`}
                style={{ transitionDelay: open ? `${0.08 + i * 0.05}s` : "0s" }}
              >
                <Link
                  href={link.href}
                  ref={i === 0 ? firstLinkRef : undefined}
                  tabIndex={open ? 0 : -1}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="num">{link.num}</span>
                  <span className="name">{link.name}</span>
                </Link>
                {link.children && (
                  <div className="menu-sub">
                    {link.children.map((child) => (
                      <Link key={child.href} href={child.href} tabIndex={open ? 0 : -1}>
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
              );
            })}
          </ul>

          <div className="menu-aside">
            <div className="panel panel--graphite frame-corners">
              <p className="label label--chroma" style={{ marginBottom: "1rem" }}>
                <span className="dot dot--chroma dot--pulse" style={{ marginRight: "0.6rem" }} />
                Current build
              </p>
              <h2 className="t-h3" style={{ marginBottom: "0.75rem" }}>
                Chroma Beta 2
              </h2>
              <p style={{ fontSize: "0.95rem", marginBottom: "1.5rem" }}>
                Smarter grading. Cleaner color. A stronger RAW foundation.
                Currently in development.
              </p>
              <Link href="/chroma" className="tlink" tabIndex={open ? 0 : -1}>
                Explore Chroma <span className="arrow">→</span>
              </Link>
            </div>
            <Link href="/account" className="tlink" tabIndex={open ? 0 : -1}>
              Account / Sign In <span className="arrow">→</span>
            </Link>
            <p className="mono label--dim" style={{ lineHeight: 1.9 }}>
              ECOSYSTEM: CHROMA IS ACTIVE.
              <br />
              CHROMANET, THE NEURAL ENGINE, IS IN TRAINING.
            </p>
          </div>
        </div>
      </nav>
    </>
  );
}
