import Image from "next/image";
import Reveal from "./Reveal";
import type { ArticleBlock } from "@/lib/news";

export default function ArticleBody({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div className="article">
      {blocks.map((block, i) => {
        const delay = Math.min(i * 0.04, 0.2);
        switch (block.type) {
          case "lead":
            return (
              <Reveal key={i} delay={delay}>
                <p className="article-lead">{block.text}</p>
              </Reveal>
            );
          case "h2":
            return (
              <Reveal key={i} delay={delay}>
                <h2 className="article-h2">{block.text}</h2>
              </Reveal>
            );
          case "p":
            return (
              <Reveal key={i} delay={delay}>
                <p className="article-p">{block.text}</p>
              </Reveal>
            );
          case "list":
            return (
              <Reveal key={i} delay={delay}>
                <ul className="feat-list article-list">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Reveal>
            );
          case "quote":
            return (
              <Reveal key={i} delay={delay}>
                <blockquote className="article-quote">{block.text}</blockquote>
              </Reveal>
            );
          case "image":
            return (
              <Reveal key={i} delay={delay}>
                <figure className="article-fig frame-corners">
                  <Image
                    src={block.src}
                    alt={block.alt}
                    width={1800}
                    height={1200}
                    sizes="(max-width: 900px) 100vw, 820px"
                    style={{ width: "100%", height: "auto", display: "block" }}
                  />
                  {block.caption && (
                    <figcaption className="mono label--dim">{block.caption}</figcaption>
                  )}
                </figure>
              </Reveal>
            );
        }
      })}
    </div>
  );
}
