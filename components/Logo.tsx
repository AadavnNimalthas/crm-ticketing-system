/* The Nimalthas company mark: the AVT aperture geometry (inner ring,
   eight radial rays, outer ring) rendered as a simple white logo.
   Product apps draw it in their own colors; the company wears white. */

const RAYS = (() => {
  const cx = 50, cy = 50, baseR = 14.5, tipR = 23, halfWidth = 4.5;
  const tris: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((-90 + i * 45) * Math.PI) / 180;
    const nx = Math.cos(a), ny = Math.sin(a);
    const px = -ny, py = nx;
    const tip = [cx + nx * tipR, cy + ny * tipR];
    const b1 = [cx + nx * baseR + px * halfWidth, cy + ny * baseR + py * halfWidth];
    const b2 = [cx + nx * baseR - px * halfWidth, cy + ny * baseR - py * halfWidth];
    tris.push(
      `${tip[0].toFixed(2)},${tip[1].toFixed(2)} ${b1[0].toFixed(2)},${b1[1].toFixed(2)} ${b2[0].toFixed(2)},${b2[1].toFixed(2)}`
    );
  }
  return tris;
})();

export default function Logo({
  size = 26,
  color = "var(--porcelain)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      <circle cx="50" cy="50" r="12" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      {RAYS.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      <circle cx="50" cy="50" r="28" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
