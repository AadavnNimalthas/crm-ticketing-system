"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Reveal from "./Reveal";
import {
  blogCategories,
  formatPublishDate,
  type BlogArticle,
} from "@/lib/blog";

/* Scheduled blogs are intentionally invisible here: no titles, no
   excerpts. The only public signal before a release is the date. */

/* The public face of the publication. Receives only articles the
   publishing system has already cleared for visibility. */

export default function BlogIndex({
  live,
  nextPublishDate,
}: {
  live: BlogArticle[];
  nextPublishDate: string | null;
}) {
  const [category, setCategory] = useState("All");

  const featured = live.find((a) => a.featured) ?? live[0] ?? null;
  const list = useMemo(
    () =>
      live.filter(
        (a) =>
          a.slug !== featured?.slug &&
          (category === "All" || a.category === category)
      ),
    [live, category, featured]
  );



  return (
    <>
      {/* masthead note */}
      <Reveal y={14}>
        <div className="idx" style={{ marginBottom: "3rem" }}>
          <span className="label label--dim">
            ONE BLOG EVERY FRIDAY · 07:00 PACIFIC
          </span>
        </div>
      </Reveal>

      {/* featured (newest live blog) or launch state */}
      {featured ? (
        <Reveal>
          <Link href={`/blog/${featured.slug}`} style={{ display: "block" }}>
            <article
              className="panel panel--hover frame-corners"
              style={{ padding: "clamp(2rem, 5vw, 4rem)", marginBottom: "4rem", position: "relative", overflow: "hidden" }}
            >
              <div
                className="glow-accent"
                style={{ width: 420, height: 420, top: "-40%", right: "-10%" }}
                aria-hidden="true"
              />
              <div style={{ position: "relative" }}>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.75rem" }}>
                  <span className="tag tag--accent">LATEST BLOG</span>
                  <span className="tag">{featured.category}</span>
                  <span className="mono label--dim" style={{ alignSelf: "center" }}>
                    {formatPublishDate(featured.publishDate)} · {featured.readTime}
                  </span>
                </div>
                <h2 className="t-h2" style={{ maxWidth: "14em", marginBottom: "1.5rem" }}>
                  {featured.title}
                </h2>
                <p className="measure" style={{ marginBottom: "2rem" }}>
                  {featured.excerpt}
                </p>
                <span className="tlink">
                  Read the blog <span className="arrow">→</span>
                </span>
              </div>
            </article>
          </Link>
        </Reveal>
      ) : (
        nextPublishDate && (
          <Reveal>
            <article
              className="panel frame-corners"
              style={{ padding: "clamp(2rem, 5vw, 4rem)", marginBottom: "4rem", position: "relative", overflow: "hidden" }}
            >
              <div
                className="glow-accent"
                style={{ width: 420, height: 420, top: "-40%", right: "-10%" }}
                aria-hidden="true"
              />
              <div style={{ position: "relative" }}>
                <span className="tag tag--accent" style={{ marginBottom: "1.75rem", display: "inline-flex" }}>
                  <span className="dot dot--pulse" />
                  ISSUE 01
                </span>
                <h2 className="t-h2" style={{ maxWidth: "16em", marginBottom: "1.5rem" }}>
                  The first blog publishes {formatPublishDate(nextPublishDate, true)}.
                </h2>
                <p className="measure">
                  One major blog every Friday at 07:00 Pacific. Color science,
                  RAW workflows, imaging technology, and the thinking behind
                  Chroma.
                </p>
              </div>
            </article>
          </Reveal>
        )
      )}

            {/* category filters, only once there is a body of published work */}
      {live.length > 1 && (
        <Reveal y={14}>
          <div
            role="tablist"
            aria-label="Filter blogs by category"
            style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "2.5rem" }}
          >
            {blogCategories.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className="tag"
                style={{
                  cursor: "pointer",
                  background: category === c ? "var(--accent)" : "transparent",
                  color: category === c ? "var(--obsidian)" : "var(--mist)",
                  borderColor: category === c ? "var(--accent)" : "var(--charcoal)",
                  transition: "all 0.3s cubic-bezier(0.22,1,0.36,1)",
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </Reveal>
      )}

      {/* published blogs */}
      {list.map((post, i) => (
        <Reveal key={post.slug} delay={Math.min(i * 0.05, 0.3)}>
          <Link href={`/blog/${post.slug}`} style={{ display: "block" }}>
            <article className="post-row">
              <span className="mono label--dim">
                {formatPublishDate(post.publishDate)}
                <br />
                {post.readTime}
              </span>
              <div>
                <h3 style={{ marginBottom: "0.6rem" }}>{post.title}</h3>
                <p style={{ fontSize: "0.95rem", maxWidth: "40em" }}>{post.excerpt}</p>
              </div>
              <div className="tags">
                <span className="tag" style={{ fontSize: "0.58rem" }}>
                  {post.category}
                </span>
              </div>
            </article>
          </Link>
        </Reveal>
      ))}

    </>
  );
}
