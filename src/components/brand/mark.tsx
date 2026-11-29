import { cn } from "@/lib/utils";

/** Marca oficial de Mycelium (geometría del brand kit). Colores solo de la paleta. */
const NODES = [
  { x: 11.41, y: 37.08, r: 6.05 },
  { x: 76.39, y: 53.93, r: 6.04 },
  { x: 44.99, y: 88.61, r: 6.03 },
  { x: 17.1, y: 70.67, r: 6.02 },
  { x: 49.48, y: 11.37, r: 6.02 },
];

export function MyceliumMark({
  className,
  color = "#A8B59A",
  pulse = false,
}: {
  className?: string;
  color?: "#A8B59A" | "#5EEAD4" | "#FBF9F6" | "#556746";
  pulse?: boolean;
}) {
  return (
    <svg viewBox="0 0 100 100" className={cn("shrink-0", className)} role="img" aria-label="Mycelium" fill="none">
      <g stroke={color} strokeWidth={3.73} strokeLinecap="round">
        {NODES.map((n, i) => (
          <line key={i} x1={38.32} y1={52.73} x2={n.x} y2={n.y} />
        ))}
      </g>
      <g fill={color}>
        <circle cx={38.32} cy={52.73} r={8.28} />
        {NODES.map((n, i) => (
          <circle key={i} cx={n.x} cy={n.y} r={n.r}>
            {pulse && (
              <animate attributeName="opacity" values="1;0.45;1" dur="2.4s" begin={`${i * 0.35}s`} repeatCount="indefinite" />
            )}
          </circle>
        ))}
      </g>
    </svg>
  );
}

export function MyceliumLockup({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <MyceliumMark className="size-7" />
      <div className="leading-none">
        <div className="font-heading text-[17px] font-semibold tracking-tight text-ink">
          Mycelium <span className="text-moss">AI</span>
        </div>
        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">Andina Alimentos · Finanzas</div>
      </div>
    </div>
  );
}
