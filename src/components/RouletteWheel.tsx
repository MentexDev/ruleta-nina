import { useMemo } from "react";
import type { Prize } from "../lib/api";

interface Props {
  prizes: Prize[];
  rotation: number;
  spinning: boolean;
}

const PALETTE = [
  "#E11D48",
  "#F59E0B",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#22C55E",
  "#EAB308",
];

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = CENTER - 8;

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
}

/**
 * Divide la etiqueta en máximo 2 líneas. Si cabe en una, devuelve una.
 * Para nombres largos busca el corte por espacio que deje las dos líneas
 * lo más balanceadas posible. Si es una sola palabra muy larga la corta a la mitad.
 */
function wrapLabel(label: string, softMax: number = 14): string[] {
  const trimmed = label.trim();
  if (trimmed.length <= softMax) return [trimmed];

  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    const mid = Math.ceil(trimmed.length / 2);
    return [trimmed.slice(0, mid), trimmed.slice(mid)];
  }

  let bestSplit = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i;
    }
  }
  return [
    words.slice(0, bestSplit).join(" "),
    words.slice(bestSplit).join(" "),
  ];
}

export default function RouletteWheel({ prizes, rotation, spinning }: Props) {
  const sectors = useMemo(() => {
    const n = prizes.length || 1;
    const sectorAngle = 360 / n;

    return prizes.map((prize, i) => {
      const startAngle = -90 + i * sectorAngle;
      const endAngle = startAngle + sectorAngle;
      const start = polar(startAngle, RADIUS);
      const end = polar(endAngle, RADIUS);
      const largeArc = sectorAngle > 180 ? 1 : 0;
      const path = `M ${CENTER} ${CENTER} L ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;

      const labelAngle = startAngle + sectorAngle / 2;
      const labelPos = polar(labelAngle, RADIUS * 0.6);
      // Etiquetas radiales (a lo largo del radio, hacia el puntero).
      // Volteamos 180° las del lado izquierdo para que no queden de cabeza
      // cuando la ruleta está estática.
      const cosAngle = Math.cos((labelAngle * Math.PI) / 180);
      const labelRotation = cosAngle < 0 ? labelAngle + 180 : labelAngle;

      return {
        path,
        color: PALETTE[i % PALETTE.length],
        lines: wrapLabel(prize.label, 14),
        labelX: labelPos.x,
        labelY: labelPos.y,
        labelRotation,
      };
    });
  }, [prizes]);

  return (
    <div className="wheel">
      <div className="wheel-pointer" aria-hidden="true" />
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="wheel-svg"
        role="img"
        aria-label="Ruleta de premios"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: spinning
            ? "transform 5s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
            : "none",
        }}
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS + 6}
          fill="#0a0a0a"
          stroke="#fff"
          strokeWidth={2}
        />
        {sectors.map((s, i) => (
          <g key={i}>
            <path d={s.path} fill={s.color} stroke="#0a0a0a" strokeWidth={2} />
            <text
              x={s.labelX}
              y={s.labelY}
              fill="#fff"
              fontSize="14"
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="middle"
              transform={`rotate(${s.labelRotation} ${s.labelX} ${s.labelY})`}
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              {s.lines.length === 1 ? (
                s.lines[0]
              ) : (
                <>
                  <tspan x={s.labelX} dy="-0.55em">
                    {s.lines[0]}
                  </tspan>
                  <tspan x={s.labelX} dy="1.15em">
                    {s.lines[1]}
                  </tspan>
                </>
              )}
            </text>
          </g>
        ))}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={26}
          fill="#fff"
          stroke="#0a0a0a"
          strokeWidth={3}
        />
        <circle cx={CENTER} cy={CENTER} r={10} fill="#0a0a0a" />
      </svg>
    </div>
  );
}

export function rotationForPrize(
  index: number,
  total: number,
  current: number
): number {
  const sectorAngle = 360 / total;
  const target = 360 - (index * sectorAngle + sectorAngle / 2);
  const fullSpins = 360 * 6;
  const currentMod = ((current % 360) + 360) % 360;
  return current + fullSpins + ((target - currentMod + 360) % 360);
}
