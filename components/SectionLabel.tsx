import Reveal from "./Reveal";

export default function SectionLabel({
  num,
  text,
  amber = false,
}: {
  num: string;
  text: string;
  amber?: boolean;
}) {
  return (
    <Reveal y={16}>
      <div className="idx">
        <span className={`label ${amber ? "label--accent" : ""}`}>
          {num} / {text}
        </span>
      </div>
    </Reveal>
  );
}
