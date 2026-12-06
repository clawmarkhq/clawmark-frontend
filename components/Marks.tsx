/** The Clawmark mark: three parallel claw strokes. */
export function Marks({ size = 28, stroke = 3 }: { size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth={stroke} strokeLinecap="round">
        <path d="M6 22 L12.5 5" />
        <path d="M11.5 24 L18 7" />
        <path d="M17 26 L23.5 9" />
      </g>
    </svg>
  );
}
