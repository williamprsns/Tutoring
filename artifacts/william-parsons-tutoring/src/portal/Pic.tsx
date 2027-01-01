import { cloneElement, type ReactElement } from "react";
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
//   any shape token + f  shaded (4f is a shaded square), in seq, row and matrix
//   matrix:3,4,5/4,5,6/5,6,?   a grid of shapes, one row per "/", "?" for the missing one
//   stack:3,2,1/2,1,1    towers of cubes on a floor, heights by row (back row first), left to right
//   tri:2  tri:2h        a triangle with that many lines from the top corner to the base (h: plus a line across)
//   house:106            a pentagon made of a square-cornered box with an isosceles roof; the top angle is given, the two sides marked ?
//   fan:5                a regular polygon cut into triangles from its top corner, the middle angle there marked ?
const STROKE = "currentColor";

function regular(n: number, cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + (n % 2 === 0 ? Math.PI / n : 0);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return <polygon points={pts.join(" ")} fill="none" stroke={STROKE} strokeWidth={2.5} strokeLinejoin="round" />;
}

function shape(raw: string, cx: number, cy: number, r: number) {
  const filled = /f$/.test(raw) && raw !== "f";
  const tok = filled ? raw.slice(0, -1) : raw;
  const el = baseShape(tok, cx, cy, r);
  if (!el || !filled) return el;
  return cloneElement(el as ReactElement<Record<string, unknown>>, { fill: "currentColor", fillOpacity: 0.55 });
}
function baseShape(tok: string, cx: number, cy: number, r: number): ReactElement | null {
  if (tok === "circle") return <circle cx={cx} cy={cy} r={r} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  if (tok === "rect") return <rect x={cx - r * 1.1} y={cy - r * 0.6} width={r * 2.2} height={r * 1.2} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  if (tok === "rhombus") return <polygon points={`${cx},${cy - r} ${cx + r * 0.7},${cy} ${cx},${cy + r} ${cx - r * 0.7},${cy}`} fill="none" stroke={STROKE} strokeWidth={2.5} />;
  const n = Number(tok);
  return Number.isFinite(n) && n >= 3 ? regular(n, cx, cy, r) : null;
}

const NAMES: Record<string, string> = { circle: "circle", rect: "rectangle", rhombus: "rhombus", "3": "triangle", "4": "square", "5": "pentagon", "6": "hexagon", "7": "heptagon", "8": "octagon" };
const nameOf = (t: string): string => (/f$/.test(t) && t !== "f" ? `shaded ${nameOf(t.slice(0, -1))}` : NAMES[t] ?? `${t}-sided shape`);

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
  if (kind === "matrix") {
    const rows = arg.split("/").map((r) => r.split(",").map((t) => t.trim()));
    const C = 86, cols = Math.max(...rows.map((r) => r.length));
    return (
      <svg viewBox={`0 0 ${cols * C + 4} ${rows.length * C + 4}`} width={cols * C + 4} className={box} role="img"
        aria-label={`A grid of shapes: ${rows.map((r) => r.map((t) => (t === "?" ? "question mark" : nameOf(t))).join(", ")).join("; next row: ")}.`}>
        {rows.map((r, i) => r.map((t, j) => (
          <g key={`${i}-${j}`}>
            <rect x={2 + j * C} y={2 + i * C} width={C} height={C} fill="none" stroke={STROKE} strokeWidth={1.5} opacity={0.6} />
            {t === "?" ? <text x={2 + j * C + C / 2} y={2 + i * C + C / 2 + 12} textAnchor="middle" fontSize={34} fill={STROKE}>?</text> : shape(t, 2 + j * C + C / 2, 2 + i * C + C / 2, 28)}
          </g>
        )))}
      </svg>
    );
  }
  if (kind === "stack") {
    // Towers of unit cubes standing on a floor, drawn in isometric view from the front-right.
    const H = arg.split("/").map((r) => r.split(",").map((x) => Math.max(0, Number(x) || 0)));
    const s = 30, cos = Math.cos(Math.PI / 6) * s, sin = Math.sin(Math.PI / 6) * s;
    const rowsN = H.length, colsN = Math.max(...H.map((r) => r.length)), top = Math.max(...H.flat(), 1);
    const ox = rowsN * cos + 10, oy = top * s + 10;
    const P = (x: number, y: number, z: number) => `${(ox + (x - y) * cos).toFixed(1)},${(oy + (x + y) * sin - z * s).toFixed(1)}`;
    const cubes: { x: number; y: number; z: number }[] = [];
    H.forEach((row, y) => row.forEach((h, x) => { for (let z = 0; z < h; z++) cubes.push({ x, y, z }); }));
    cubes.sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
    const w = (rowsN + colsN) * cos + 20, h = oy + (rowsN + colsN) * sin + 10;
    return (
      <svg viewBox={`0 0 ${w.toFixed(0)} ${h.toFixed(0)}`} width={Math.round(w)} className={box} role="img" aria-label="Towers of cubes standing on a floor.">
        {cubes.map(({ x, y, z }, i) => (
          <g key={i} stroke={STROKE} strokeWidth={1.5} strokeLinejoin="round">
            <polygon points={`${P(x, y, z + 1)} ${P(x + 1, y, z + 1)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`} fill="#f1f5f9" />
            <polygon points={`${P(x, y + 1, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`} fill="#cbd5e1" />
            <polygon points={`${P(x + 1, y, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x + 1, y, z + 1)}`} fill="#94a3b8" />
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "tri") {
    const k = Math.max(0, Math.min(5, parseInt(arg, 10) || 0)), across = /h/.test(arg);
    const A = [110, 12], L = [12, 182], R = [208, 182];
    const at = (t: number, y: number) => { const f = (y - A[1]) / (L[1] - A[1]); return [A[0] + (L[0] + t * (R[0] - L[0]) - A[0]) * f, y]; };
    const midY = 110, ends = at(0, midY), ende = at(1, midY);
    return (
      <svg viewBox="0 0 220 194" width={220} className={box} role="img" aria-label={`A triangle with ${k} line${k === 1 ? "" : "s"} from the top corner down to the base${across ? ", and one line straight across the middle" : ""}.`}>
        <polygon points={`${A} ${L} ${R}`} fill="none" stroke={STROKE} strokeWidth={2.5} strokeLinejoin="round" />
        {Array.from({ length: k }, (_, i) => { const t = (i + 1) / (k + 1); return <line key={i} x1={A[0]} y1={A[1]} x2={L[0] + t * (R[0] - L[0])} y2={L[1]} stroke={STROKE} strokeWidth={2} />; })}
        {across && <line x1={ends[0]} y1={midY} x2={ende[0]} y2={midY} stroke={STROKE} strokeWidth={2} />}
      </svg>
    );
  }
  if (kind === "house") {
    const top = Math.max(40, Math.min(160, Number(arg) || 106)), hw = 84, wall = 84, cx = 110, y0 = 16;
    const eave = y0 + hw / Math.tan((top * Math.PI) / 360), L = cx - hw, R = cx + hw, B = eave + wall;
    const tick = (x1: number, y1: number, x2: number, y2: number) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1), nx = (-(y2 - y1) / d) * 7, ny = ((x2 - x1) / d) * 7; return <line x1={mx - nx} y1={my - ny} x2={mx + nx} y2={my + ny} stroke={STROKE} strokeWidth={2} />; };
    return (
      <svg viewBox={`0 0 220 ${(B + 12).toFixed(0)}`} width={240} className={box} role="img" aria-label={`A five-sided house shape. The two bottom corners are right angles, the top angle is ${top} degrees, the two roof sides are equal, and the two angles where the roof meets the walls are marked with question marks.`}>
        <polygon points={`${cx},${y0} ${R},${eave} ${R},${B} ${L},${B} ${L},${eave}`} fill="none" stroke={STROKE} strokeWidth={2.5} strokeLinejoin="round" />
        {tick(L, eave, cx, y0)}{tick(cx, y0, R, eave)}
        <polyline points={`${L + 14},${B} ${L + 14},${B - 14} ${L},${B - 14}`} fill="none" stroke={STROKE} strokeWidth={2} />
        <polyline points={`${R - 14},${B} ${R - 14},${B - 14} ${R},${B - 14}`} fill="none" stroke={STROKE} strokeWidth={2} />
        <text x={cx} y={y0 + 32} textAnchor="middle" fontSize={17} fill={STROKE}>{top}°</text>
        <text x={L + 16} y={eave + 12} textAnchor="middle" fontSize={20} fontWeight={700} fill={STROKE}>?</text>
        <text x={R - 16} y={eave + 12} textAnchor="middle" fontSize={20} fontWeight={700} fill={STROKE}>?</text>
      </svg>
    );
  }
  if (kind === "fan") {
    const n = Math.max(5, Math.min(9, Number(arg) || 5)), r = 92, cx = 100, cy = 102;
    const pt = (i: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    return (
      <svg viewBox="0 0 200 200" width={220} className={box} role="img" aria-label={`A regular ${nameOf(String(n))} with straight lines from its top corner cutting it into ${n - 2} triangles. The middle angle at the top corner is marked with a question mark.`}>
        <polygon points={Array.from({ length: n }, (_, i) => pt(i).map((v) => v.toFixed(1)).join(",")).join(" ")} fill="none" stroke={STROKE} strokeWidth={2.5} strokeLinejoin="round" />
        {Array.from({ length: n - 3 }, (_, i) => { const [x, y] = pt(i + 2); return <line key={i} x1={cx} y1={cy - r} x2={x} y2={y} stroke={STROKE} strokeWidth={2} />; })}
        <text x={cx} y={cy - r + 48} textAnchor="middle" fontSize={20} fontWeight={700} fill={STROKE}>?</text>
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
