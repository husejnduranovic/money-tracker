const [WIDTH, HEIGHT, EDGE] = [92, 30, 4];
/** Fewer months than this are not a line that says something. */
export const ENOUGH_FOR_LINE = 3;

/** The last months of a category as a small line, without numbers. The last month stands as a point at the end. */
export function SmallLine({ amounts, color, className }: { amounts: number[]; color: string; className?: string }) {
  if (amounts.length < ENOUGH_FOR_LINE) return null;
  const largest = Math.max(1, ...amounts);
  const points = amounts.map((amount, index) => [EDGE + (index * (WIDTH - 2 * EDGE)) / (amounts.length - 1), HEIGHT - EDGE - (amount * (HEIGHT - 2 * EDGE)) / largest] as const);
  const line = points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  const [lastX, lastY] = points.at(-1)!;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} aria-hidden fill="none" className={className} style={{ color }}>
      <path d={`M${line}L${lastX} ${HEIGHT}L${EDGE} ${HEIGHT}Z`} fill="currentColor" opacity="0.16" />
      <path d={`M${line}`} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r="3.5" fill="currentColor" />
    </svg>
  );
}
