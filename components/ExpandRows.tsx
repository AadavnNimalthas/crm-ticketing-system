import Reveal from "./Reveal";

/* Editorial rows that expand on hover (or keyboard focus) to reveal a
   beginner-friendly explanation. Pure CSS animation, no click required. */

export type ExpandItem = {
  title: string;
  note: string;
  detail: string;
};

export default function ExpandRows({ items }: { items: ExpandItem[] }) {
  return (
    <div>
      {items.map((item, i) => (
        <Reveal key={item.title} delay={i * 0.06}>
          <div className="xrow" tabIndex={0}>
            <div className="xrow-head">
              <span className="mono label--dim">{String(i + 1).padStart(2, "0")}</span>
              <h3>{item.title}</h3>
              <p className="xrow-note">{item.note}</p>
            </div>
            <div className="xrow-detail" aria-hidden={false}>
              <div>
                <div className="xrow-detail-grid">
                  <span aria-hidden="true" />
                  <p>{item.detail}</p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
