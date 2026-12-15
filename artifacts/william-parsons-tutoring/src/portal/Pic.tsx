import type { ReactElement } from "react";
// Draws the small pictures the reasoning questions refer to, from a short description stored with the question:
//   seq:4,5,6            regular shapes with that many sides, in a row, then a "?"
//   poly:6               one regular shape
//   row:rect,4,3,rhombus shapes labelled A, B, C, D (a number is a regular shape with that many sides)
//   arrow                an arrow pointing up
//   net                  a cube net with faces numbered 1-6
//   cube:3               a cube built from 3 x 3 x 3 small cubes
//   net:stairs           a staircase cube net (pairs 1-2, 3-4, 5-6 stepping down)
//   rect                 a rectangle that isn't a square
//   grid                 a 2 x 2 grid with a star in the top-left square
const STROKE = "currentColor";

function regular(n: number, cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + (n % 2 === 0 ? Math.PI / n : 0);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return <polygon points={pts.join(" ")} fill="none" stroke={STROKE} strokeWidth={2.5} strokeLinejoin="round" />;
}

function shape(tok: string, cx: number, cy: number, r: number) {
  if (tok === "circle") return <circle cx={cx} cy={cy} r={r} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  if (tok === "rect") return <rect x={cx - r * 1.1} y={cy - r * 0.6} width={r * 2.2} height={r * 1.2} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  if (tok === "rhombus") return <polygon points={`${cx},${cy - r} ${cx + r * 0.7},${cy} ${cx},${cy + r} ${cx - r * 0.7},${cy}`} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  const n = Number(tok);
  return Number.isFinite(n) && n >= 3 ? regular(n, cx, cy, r) : null;
}

const NAMES: Record<string, string> = { circle: "circle", rect: "rectangle", rhombus: "rhombus", "3": "triangle", "4": "square", "5": "pentagon", "6": "hexagon", "7": "heptagon", "8": "octagon" };
const nameOf = (t: string) => NAMES[t] ?? `${t}-sided shape`;

function cubeStack(n: number) {
  // Isometric drawing of an n x n x n cube with its small cubes outlined on the three visible faces.
  const s = 22, cos = Math.cos(Math.PI / 6) * s, sin = Math.sin(Math.PI / 6) * s;
  const ox = 20 + n * cos, oy = 12 + n * sin;
  const P = (x: number, y: number, z: number) => [ox + (x - y) * cos, oy + (x + y) * sin - z * s] as const;
  const lines: ReactElement[] = [];
  const L = (a: readonly [number, number], b: readonly [number, number], k: string) =>
    lines.push(<line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={STROKE} strokeWidth={1.5} />);
  for (let i = 0; i <= n; i++) {
    L(P(i, 0, n), P(i, n, n), `t1${i}`); L(P(0, i, n), P(n, i, n), `t2${i}`); // top
    L(P(i, n, 0), P(i, n, n), `l1${i}`); L(P(0, n, i), P(n, n, i), `l2${i}`); // left-front
    L(P(n, i, 0), P(n, i, n), `r1${i}`); L(P(n, 0, i), P(n, n, i), `r2${i}`); // right-front
  }
  const w = 2 * ox, h = oy + n * 2 * sin + 8;
  return { lines, w, h };
}

export function Pic({ spec, className = "" }: { spec?: string; className?: string }) {
  if (!spec) return null;
  const [kind, arg = ""] = spec.split(":");
  const box = `my-3 block h-auto max-w-full text-foreground ${className}`;

  if (kind === "seq" || kind === "row") {
    const toks = arg.split(",").map((t) => t.trim()).filter(Boolean);
    const cells = kind === "seq" ? [...toks, "?"] : toks;
    const W = 90;
    const label = kind === "seq" ? `A row of shapes: ${toks.map(nameOf).join(", ")}, then a question mark.` : `Four shapes: ${toks.map((t, i) => `${"ABCD"[i]} ${nameOf(t)}`).join(", ")}.`;
    return (
      <svg viewBox={`0 0 ${cells.length * W} ${kind === "row" ? 110 : 90}`} width={cells.length * W} className={box} role="img" aria-label={label}>
        {cells.map((t, i) => (
          <g key={i}>
            {t === "?" ? <text x={i * W + W / 2} y={56} textAnchor="middle" fontSize={34} fill={STROKE}>?</text> : shape(t, i * W + W / 2, 45, 30)}
            {kind === "row" && <text x={i * W + W / 2} y={103} textAnchor="middle" fontSize={16} fontWeight={600} fill={STROKE}>{"ABCD"[i]}</text>}
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "poly") {
    const n = Number(arg);
    return <svg viewBox="0 0 120 120" width={120} className={box} role="img" aria-label={`A regular ${nameOf(arg)}.`}>{regular(n, 60, 60, 50)}</svg>;
  }
  if (kind === "arrow") {
    return (
      <svg viewBox="0 0 100 120" width={100} className={box} role="img" aria-label="An arrow pointing straight up.">
        <line x1={50} y1={108} x2={50} y2={24} stroke={STROKE} strokeWidth={6} strokeLinecap="round" />
        <polygon points="50,6 28,38 72,38" fill={STROKE} />
      </svg>
    );
  }
  if (kind === "rect") {
    return <svg viewBox="0 0 170 100" width={170} className={box} role="img" aria-label="A rectangle that is wider than it is tall."><rect x={8} y={14} width={154} height={72} fill="none" stroke={STROKE} strokeWidth={2.5} /></svg>;
  }
  if (kind === "net" && arg === "stairs") {
    const s = 40, faces: [number, number, number][] = [[1, 0, 0], [2, 1, 0], [3, 1, 1], [4, 2, 1], [5, 2, 2], [6, 3, 2]];
    return (
      <svg viewBox={`0 0 ${s * 4 + 8} ${s * 3 + 8}`} width={s * 4 + 8} className={box} role="img"
        aria-label="A staircase cube net: faces 1 and 2 side by side on the top row; 3 and 4 on the middle row, with 3 under 2; 5 and 6 on the bottom row, with 5 under 4.">
        {faces.map(([n, cx, cy]) => (
          <g key={n}>
            <rect x={4 + cx * s} y={4 + cy * s} width={s} height={s} fill="none" stroke={STROKE} strokeWidth={2} />
            <text x={4 + cx * s + s / 2} y={4 + cy * s + s / 2 + 7} textAnchor="middle" fontSize={20} fill={STROKE}>{n}</text>
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "net") {
    // A column of four faces (1-4) with 5 and 6 either side of face 2.
    const s = 44, x0 = 60, y0 = 6;
    const faces: [number, number, number][] = [[1, 1, 0], [2, 1, 1], [3, 1, 2], [4, 1, 3], [5, 0, 1], [6, 2, 1]];
    return (
      <svg viewBox={`0 0 ${x0 * 2 + s} ${y0 * 2 + s * 4}`} width={x0 * 2 + s} className={box} role="img"
        aria-label="A cube net: faces 1, 2, 3 and 4 in a column, with face 5 to the left of face 2 and face 6 to the right of face 2.">
        {faces.map(([n, cx, cy]) => (
          <g key={n}>
            <rect x={x0 - s + cx * s} y={y0 + cy * s} width={s} height={s} fill="none" stroke={STROKE} strokeWidth={2} />
            <text x={x0 - s + cx * s + s / 2} y={y0 + cy * s + s / 2 + 7} textAnchor="middle" fontSize={20} fill={STROKE}>{n}</text>
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "cube") {
    const n = Math.max(1, Math.min(5, Number(arg) || 2));
    const { lines, w, h } = cubeStack(n);
    return <svg viewBox={`0 0 ${w} ${h}`} width={w} className={box} role="img" aria-label={`A big cube made of ${n} by ${n} by ${n} small cubes.`}>{lines}</svg>;
  }
  if (kind === "grid") {
    return (
      <svg viewBox="0 0 132 132" width={132} className={box} role="img" aria-label="A 2 by 2 grid with a star in the top-left square.">
        {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={6 + c * 60} y={6 + r * 60} width={60} height={60} fill="none" stroke={STROKE} strokeWidth={2} />))}
        <text x={36} y={48} textAnchor="middle" fontSize={34} fill={STROKE}>★</text>
      </svg>
    );
  }
  return null;
}
