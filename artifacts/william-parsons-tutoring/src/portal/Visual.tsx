// The visuals library: method pictures William can show under a question during a live lesson.
// Each kind draws from a few numbers, so one visual works for any question with the same idea.
// With reveal off, the working shows "?" blanks for the pupil to fill in out loud; reveal fills them in.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pic } from "./Pic";
import { Frac, Maths } from "./Maths";
import { phetUrl } from "./data";

type P = Record<string, unknown>;
const num = (v: unknown, d = 0) => (typeof v === "number" ? v : Number(v ?? d));
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const str = (v: unknown) => (v == null ? "" : String(v));
const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-GB") : String(Math.round(n * 1000) / 1000));

function Blank({ show, children }: { show: boolean; children: ReactNode }) {
  return show
    ? <span className="rounded bg-emerald-100 px-1 font-semibold text-emerald-900">{children}</span>
    : <span className="inline-block min-w-[1.6em] rounded border border-dashed border-sky-500 px-1 text-center text-sky-700">?</span>;
}
const Box = ({ children, className = "" }: { children: ReactNode; className?: string }) =>
  <span className={`inline-flex min-h-[40px] items-center justify-center rounded-md border border-border bg-card px-3 py-1 ${className}`}>{children}</span>;

export const VISUAL_KINDS: { kind: string; label: string; fields: { key: string; label: string; kind: "number" | "text" | "list" }[] }[] = [
  { kind: "partition", label: "Split into hundreds, tens and ones (adding)", fields: [{ key: "a", label: "First number", kind: "number" }, { key: "b", label: "Second number", kind: "number" }] },
  { kind: "nines", label: "Make 9s, last digit makes 10 (subtracting from 100, 1000…)", fields: [{ key: "start", label: "Round number (100, 1000…)", kind: "number" }, { key: "sub", label: "Take away", kind: "number" }] },
  { kind: "numberline", label: "Number line", fields: [{ key: "start", label: "From", kind: "number" }, { key: "end", label: "To", kind: "number" }, { key: "step", label: "Step", kind: "number" }, { key: "marks", label: "Points to mark (comma separated)", kind: "list" }] },
  { kind: "placevalue", label: "Place-value grid (column adding)", fields: [{ key: "numbers", label: "Numbers (comma separated)", kind: "list" }] },
  { kind: "bar", label: "Bar model (fractions, ratio)", fields: [{ key: "parts", label: "Equal boxes", kind: "number" }, { key: "shaded", label: "Shaded boxes", kind: "number" }, { key: "total", label: "Whole bar is (blank if unknown)", kind: "number" }, { key: "shadedValue", label: "Shaded part is (blank if unknown)", kind: "number" }] },
  { kind: "triangle", label: "Triangle angles (drawn to scale, third angle hidden)", fields: [{ key: "a", label: "Angle at the left (°)", kind: "number" }, { key: "b", label: "Angle at the right (°)", kind: "number" }] },
  { kind: "split", label: "Bar split into parts (angles, totals)", fields: [{ key: "total", label: "Total", kind: "number" }, { key: "parts", label: "Parts, ? for the unknown (comma separated)", kind: "list" }] },
  { kind: "machine", label: "Function machine (run it backwards)", fields: [{ key: "input", label: "Input", kind: "text" }, { key: "steps", label: "Steps, like × 2, + 7 (comma separated)", kind: "list" }, { key: "output", label: "Output", kind: "text" }] },
  { kind: "venn", label: "Factor Venn diagram (HCF, simplifying)", fields: [{ key: "a", label: "First number", kind: "number" }, { key: "b", label: "Second number", kind: "number" }] },
  { kind: "wall", label: "Fraction wall (equivalent fractions)", fields: [{ key: "num", label: "Top", kind: "number" }, { key: "den", label: "Bottom", kind: "number" }, { key: "group", label: "Group in", kind: "number" }] },
  { kind: "factortree", label: "Factor tree (he fills it in)", fields: [{ key: "n", label: "Number", kind: "number" }] },
  { kind: "bricks", label: "Prime bricks: HCF and LCM step by step", fields: [{ key: "a", label: "First number", kind: "number" }, { key: "b", label: "Second number", kind: "number" }] },
  { kind: "rainbow", label: "Factor-pair rainbow (why you only test up to the square root)", fields: [{ key: "n", label: "Number", kind: "number" }] },
  { kind: "hundred", label: "Hundred square (percentages)", fields: [{ key: "percent", label: "Shade", kind: "number" }] },
  { kind: "lists", label: "Lists of multiples (LCM)", fields: [{ key: "a", label: "First number", kind: "number" }, { key: "b", label: "Second number", kind: "number" }, { key: "count", label: "How many", kind: "number" }] },
  { kind: "area", label: "Area model", fields: [{ key: "w", label: "Width", kind: "number" }, { key: "h", label: "Height", kind: "number" }] },
  { kind: "counters", label: "Counters (probability)", fields: [{ key: "red", label: "Red", kind: "number" }, { key: "blue", label: "Blue", kind: "number" }] },
  { kind: "alphabet", label: "Alphabet strip (codes)", fields: [{ key: "shift", label: "Shift each letter by", kind: "number" }, { key: "word", label: "Word", kind: "text" }] },
  { kind: "forces", label: "Force arrows", fields: [{ key: "left", label: "Pushes left (comma separated)", kind: "list" }, { key: "right", label: "Pushes right (comma separated)", kind: "list" }] },
  { kind: "flow", label: "Steps with arrows", fields: [{ key: "items", label: "Boxes (comma separated)", kind: "list" }, { key: "caption", label: "Caption", kind: "text" }] },
  { kind: "scale", label: "Ratio table (recipes, speed, weight, scaling)", fields: [{ key: "known", label: "What you know (left, right)", kind: "list" }, { key: "ask", label: "Asked about (left)", kind: "number" }, { key: "left", label: "Left unit", kind: "text" }, { key: "right", label: "Right unit", kind: "text" }] },
  { kind: "mean", label: "Total, then share (mean)", fields: [{ key: "numbers", label: "Numbers (comma separated)", kind: "list" }, { key: "total", label: "Or a total to share", kind: "number" }, { key: "count", label: "Shared between", kind: "number" }] },
  { kind: "sequence", label: "Sequence with its gaps", fields: [{ key: "terms", label: "Terms (comma separated)", kind: "list" }] },
  { kind: "triangletypes", label: "Types of triangle (notes card: names, equal sides and equal angles)", fields: [{ key: "angle", label: "Two-answer example: an isosceles angle (blank to hide)", kind: "number" }] },
  { kind: "polyfan", label: "Polygon cut into triangles from one corner (angle total)", fields: [{ key: "n", label: "Number of sides (3 to 10)", kind: "number" }] },
  { kind: "dissolve", label: "Dissolving on a scale (mass stays the same)", fields: [{ key: "solute", label: "Grams of solid", kind: "number" }, { key: "water", label: "Grams of water", kind: "number" }, { key: "what", label: "Solid (salt, sugar…)", kind: "text" }] },
  { kind: "balloon", label: "Sealed reaction on a scale (balloon fills, mass stays the same)", fields: [{ key: "mass", label: "Starting mass (g)", kind: "number" }] },
  { kind: "lifecycle", label: "Life cycle circle", fields: [{ key: "animal", label: "Animal", kind: "text" }, { key: "stages", label: "Stages in order (comma separated)", kind: "list" }] },
  { kind: "shadow", label: "Torch, puppet and shadow (move the puppet)", fields: [{ key: "d", label: "Torch to puppet (cm)", kind: "number" }, { key: "wall", label: "Torch to wall (cm)", kind: "number" }, { key: "h", label: "Puppet height (cm)", kind: "number" }] },
  { kind: "twotrees", label: "Two factor trees, same primes (split one step at a time)", fields: [{ key: "n", label: "Number", kind: "number" }] },
  { kind: "ladder", label: "Prime ladder: divide by the smallest prime, step by step", fields: [{ key: "n", label: "Number", kind: "number" }] },
  { kind: "border", label: "Path round a pool (area of a border)", fields: [{ key: "L", label: "Pool length (m)", kind: "number" }, { key: "W", label: "Pool width (m)", kind: "number" }, { key: "p", label: "Path width (m)", kind: "number" }] },
  { kind: "note", label: "Key-idea card", fields: [{ key: "lines", label: "Lines (comma separated)", kind: "list" }] },
];

/** Kinds whose numbers he can change himself during a lesson (everything drawn from numbers). */
const TUNABLE = new Set(VISUAL_KINDS.map((k) => k.kind).filter((k) => !["note", "factortree", "triangletypes", "lifecycle"].includes(k)));
const TEXT_LISTS = new Set(["items", "lines", "numbers", "steps"]);

/** The editable fields of a visual, as text, from its params. */
export function fieldsFromParams(kind: string, params: P): Record<string, string> {
  const spec = VISUAL_KINDS.find((k) => k.kind === kind);
  if (!spec) return {};
  return Object.fromEntries(spec.fields.map((f) => {
    const v = params[f.key];
    return [f.key, v == null ? "" : Array.isArray(v) ? v.map((x) => (typeof x === "object" ? (x as { at?: unknown }).at : x)).join(", ") : String(v)];
  }));
}
/** Turn typed fields back into params (numbers where it's a number field). Keeps any params the form doesn't cover. */
export function paramsFromFields(kind: string, vals: Record<string, string>, base: P = {}): P {
  const spec = VISUAL_KINDS.find((k) => k.kind === kind);
  if (!spec) return base;
  const out: P = { ...base };
  for (const f of spec.fields) {
    const raw = (vals[f.key] ?? "").trim();
    if (raw === "") { delete out[f.key]; continue; }
    if (f.kind === "number") { const n = Number(raw); if (!Number.isNaN(n)) out[f.key] = n; }
    else if (f.kind === "list") out[f.key] = raw.split(",").map((x) => x.trim()).filter(Boolean).map((x) => (!TEXT_LISTS.has(f.key) && !Number.isNaN(Number(x)) ? Number(x) : x));
    else out[f.key] = raw;
  }
  return out;
}

export function Visual({ kind, params: p, reveal = false, title, onTool, tool, readOnly = false, tunable = false }: {
  kind: string; params: P; reveal?: boolean; title?: string;
  /** Factor tree and changed numbers: called with its state as he uses it. */ onTool?: (t: Record<string, unknown>) => void;
  /** State to show (the tutor's mirror of his screen). */ tool?: Record<string, unknown> | null; readOnly?: boolean;
  /** Show "Change the numbers", so one visual works for any question with the same idea. */ tunable?: boolean;
}) {
  const [own, setOwn] = useState<P | null>(null);
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  // A new visual on his screen starts from William's numbers again.
  const sig = `${kind}:${JSON.stringify(p)}`;
  useEffect(() => { setOwn(null); setOpen(false); }, [sig]);
  const mirrored = readOnly && tool && tool.kind === "tune" && tool.base === kind ? (tool.params as P) : null;
  const params = mirrored ?? own ?? p;
  const canTune = tunable && !readOnly && TUNABLE.has(kind);
  const spec = VISUAL_KINDS.find((k) => k.kind === kind);
  function change(next: Record<string, string>) {
    setVals(next);
    const np = paramsFromFields(kind, next, p);
    setOwn(np);
    onTool?.({ kind: "tune", base: kind, params: np });
  }
  return (
    <figure className="my-3 rounded-md border border-sky-300 bg-sky-50/60 p-3 text-foreground" aria-label={title ?? "Visual"}>
      {(title || canTune) && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          {title ? <figcaption className="text-sm font-medium text-sky-900">🔍 {title}</figcaption> : <span />}
          {canTune && spec && (
            <button type="button" className="min-h-[36px] rounded-md border border-sky-400 bg-card px-3 text-sm text-sky-900" aria-expanded={open}
              onClick={() => { if (!open) setVals(fieldsFromParams(kind, params)); setOpen(!open); }}>{open ? "Done" : "✏️ Change the numbers"}</button>
          )}
        </div>
      )}
      {mirrored && <p className="mb-2 text-xs text-sky-900">He changed the numbers: {Object.entries(fieldsFromParams(kind, mirrored)).filter(([, v]) => v).map(([k, v]) => `${spec?.fields.find((f) => f.key === k)?.label ?? k} ${v}`).join(" · ")}</p>}
      {open && spec && (
        <div className="mb-3 grid gap-2 rounded-md border border-sky-200 bg-card p-2 sm:grid-cols-2">
          {spec.fields.map((f) => (
            <label key={f.key} className="text-sm">{f.label}
              <input className="mt-1 block min-h-[44px] w-full rounded-md border border-input bg-card px-3 text-base" inputMode={f.kind === "number" ? "decimal" : "text"}
                value={vals[f.key] ?? ""} onChange={(e) => change({ ...vals, [f.key]: e.target.value })} />
            </label>
          ))}
          {own && <button type="button" className="min-h-[36px] justify-self-start text-sm underline" onClick={() => { setOwn(null); setVals(fieldsFromParams(kind, p)); onTool?.({ kind: "tune", base: kind, params: p }); }}>Back to the first numbers</button>}
        </div>
      )}
      <Body kind={kind} p={params} r={reveal} onTool={onTool} tool={tool} readOnly={readOnly} />
    </figure>
  );
}

function Body({ kind, p, r, onTool, tool, readOnly }: { kind: string; p: P; r: boolean; onTool?: (t: Record<string, unknown>) => void; tool?: Record<string, unknown> | null; readOnly: boolean }) {
  switch (kind) {
    case "partition": {
      // Split each number into its place values (400 + 80 + 7), add each place, then add the totals.
      const a = Math.round(num(p.a)), b = Math.round(num(p.b));
      const places = [[1000000, "Millions"], [100000, "Hundred thousands"], [10000, "Ten thousands"], [1000, "Thousands"], [100, "Hundreds"], [10, "Tens"], [1, "Ones"]] as const;
      const digit = (n: number, v: number) => Math.floor(Math.abs(n) / v) % 10 * v;
      const top = Math.max(Math.abs(a), Math.abs(b), 1);
      const used = places.filter(([v]) => v <= top && (digit(a, v) || digit(b, v) || v === 1));
      const split = (n: number) => used.map(([v]) => digit(n, v)).filter((x, i, xs) => x || i === xs.length - 1).join(" + ");
      const sums = used.map(([v, name]) => ({ name, x: digit(a, v), y: digit(b, v) }));
      return (
        <div className="space-y-1 font-mono text-lg">
          <p>{a} = {split(a)}</p>
          <p>{b} = {split(b)}</p>
          {sums.map((row) => <p key={row.name}>{row.name}: {row.x} + {row.y} = <Blank show={r}>{row.x + row.y}</Blank></p>)}
          <p>Together: {sums.map((row, i) => <span key={row.name}>{i ? " + " : ""}<Blank show={r}>{row.x + row.y}</Blank></span>)} = <Blank show={r}>{a + b}</Blank></p>
        </div>
      );
    }
    case "nines": {
      const start = num(p.start, 1000), sub = num(p.sub), width = String(start).length - 1;
      const digits = String(sub).padStart(width, "0").split("").map(Number);
      const res = digits.map((d, i) => (i === digits.length - 1 ? 10 - d : 9 - d));
      return (
        <div>
          <p className="mb-2 text-sm">{fmt(start)} is {fmt(start - 1)} + 1, so each digit pairs up to make 9, and the last one makes 10.</p>
          <div className="flex flex-wrap gap-2 font-mono text-lg">
            {digits.map((d, i) => (
              <div key={i} className="flex flex-col items-center rounded-md border border-border bg-card px-3 py-2">
                <span>{d}</span>
                <span className="text-xs text-muted-foreground">+ ? = {i === digits.length - 1 ? 10 : 9}</span>
                <Blank show={r}>{res[i]}</Blank>
              </div>
            ))}
          </div>
          <p className="mt-2 font-mono text-lg">{fmt(start)} − {fmt(sub)} = <Blank show={r}>{fmt(start - sub)}</Blank></p>
        </div>
      );
    }
    case "numberline": return <NumberLine p={p} r={r} />;
    case "triangle": return <Triangle a={num(p.a, 60)} b={num(p.b, 60)} r={r} />;
    case "placevalue": {
      const nums = arr<string>(p.numbers).map(str);
      const ints = Math.max(...nums.map((n) => n.split(".")[0].length), 2);
      const decs = Math.max(...nums.map((n) => (n.split(".")[1] ?? "").length), 0);
      const heads = ["thousands", "hundreds", "tens", "ones"].slice(-ints).concat(decs ? ["·", ...["tenths", "hundredths", "thousandths"].slice(0, decs)] : []);
      const cells = (n: string) => { const [i, d = ""] = n.split("."); return [...i.padStart(ints, " ").split(""), ...(decs ? [".", ...d.padEnd(decs, "0").split("")] : [])]; };
      const total = nums.reduce((s, n) => s + Number(n), 0).toFixed(decs);
      return (
        <table className="font-mono text-lg" aria-label="Place-value grid">
          <thead><tr>{heads.map((h, i) => <th key={i} className="px-2 text-xs font-normal text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>
            {nums.map((n, i) => <tr key={i}>{cells(n).map((c, j) => <td key={j} className="border border-border px-3 py-1 text-center">{c.trim()}</td>)}</tr>)}
            <tr>{cells(total).map((c, j) => <td key={j} className="border-2 border-sky-500 px-3 py-1 text-center">{c === "." ? "." : <Blank show={r}>{c.trim()}</Blank>}</td>)}</tr>
          </tbody>
        </table>
      );
    }
    case "bar": {
      const parts = num(p.parts, 4), shaded = num(p.shaded), total = p.total != null ? num(p.total) : null, sv = p.shadedValue != null ? num(p.shadedValue) : null;
      const groups = arr<number>(p.groups), unit = str(p.unit), fv = p.firstValue != null ? num(p.firstValue) : null;
      const each = total != null ? total / parts : sv != null ? sv / shaded : fv != null && groups.length ? fv / groups[0] : null;
      const u = (v: number) => (unit === "£" ? `£${fmt(v)}` : `${fmt(v)}${unit}`);
      return (
        <div className="max-w-xl">
          <p className="mb-1 text-center text-sm">Whole bar: {total != null ? u(total) : <Blank show={r}>{each != null ? u(each * parts) : "?"}</Blank>}{fv != null && groups.length ? ` · 🟦 ${groups[0]} parts are ${u(fv)}` : ""}</p>
          <div className="flex">
            {Array.from({ length: parts }, (_, i) => (
              <div key={i} className={`flex h-12 flex-1 items-center justify-center border border-foreground/60 text-sm ${groups.length ? (i < groups[0] ? "bg-sky-200" : "bg-amber-200") : i < shaded ? "bg-sky-300" : "bg-card"} ${groups.length && i === groups[0] ? "ml-2" : ""}`}>
                {each != null ? <Blank show={r}>{u(each)}</Blank> : ""}
              </div>
            ))}
          </div>
          {groups.length > 0 ? (
            <p className="mt-1 text-sm">{groups.map((gn, gi) => <span key={gi} className="mr-4">{gi === 0 ? "🟦" : "🟨"} {gn} part{gn > 1 ? "s" : ""}: {gi === 0 && fv != null ? u(fv) : <Blank show={r}>{each != null ? u(each * gn) : "?"}</Blank>}</span>)}</p>
          ) : (
            <p className="mt-1 text-sm">Shaded ({shaded} of {parts} boxes): {sv != null ? u(sv) : <Blank show={r}>{each != null ? u(each * shaded) : "?"}</Blank>}</p>
          )}
        </div>
      );
    }
    case "split": {
      const total = num(p.total), parts = arr<number | string>(p.parts), unit = str(p.unit);
      const known = parts.filter((x) => typeof x === "number" || !Number.isNaN(Number(x)) && x !== "?").map(Number);
      const missing = total - known.reduce((s, x) => s + x, 0);
      return (
        <div className="max-w-xl">
          <p className="mb-1 text-center text-sm">Total {fmt(total)}{unit}</p>
          <div className="flex">
            {parts.map((x, i) => {
              const v = x === "?" ? missing : Number(x);
              return <div key={i} style={{ flexGrow: Math.max(v, total / 12) }} className={`flex h-12 items-center justify-center border border-foreground/60 text-sm ${x === "?" ? "bg-amber-100" : "bg-sky-200"}`}>
                {x === "?" ? <Blank show={r}>{fmt(missing)}{unit}</Blank> : `${fmt(v)}${unit}`}
              </div>;
            })}
          </div>
        </div>
      );
    }
    case "machine": {
      const steps = arr<string>(p.steps).map(str), out = str(p.output);
      const inv = (s: string) => { const [op, ...rest] = s.trim().split(/\s+/); const v = rest.join(" "); return `${({ "×": "÷", "÷": "×", "+": "−", "−": "+", "-": "+" } as Record<string, string>)[op] ?? "undo"} ${v}`; };
      const back = [...steps].reverse().map(inv);
      let val = Number(out); const vals: (number | null)[] = [];
      for (const s of back) { const [op, v] = s.split(/\s+/); const n = Number(v); if (Number.isNaN(val) || Number.isNaN(n)) { vals.push(null); continue; } val = op === "÷" ? val / n : op === "×" ? val * n : op === "+" ? val + n : val - n; vals.push(val); }
      const Arrow = () => <span aria-hidden className="text-xl text-sky-700">→</span>;
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2"><Box>{str(p.input) || "?"}</Box>{steps.map((s, i) => <span key={i} className="flex items-center gap-2"><Arrow /><Box className="bg-sky-200 font-medium"><Maths text={s} /></Box></span>)}<Arrow /><Box>{out}</Box></div>
          <p className="text-sm">Backwards, undo each step:</p>
          <div className="flex flex-wrap items-center gap-2"><Box>{out}</Box>{back.map((s, i) => <span key={i} className="flex items-center gap-2"><Arrow /><Box className="bg-amber-100 font-medium"><Blank show={r}>{s}</Blank></Box><Arrow /><Box><Blank show={r}>{vals[i] != null ? fmt(vals[i]!) : "?"}</Blank></Box></span>)}</div>
        </div>
      );
    }
    case "venn": return <Venn a={num(p.a)} b={num(p.b)} r={r} />;
    case "wall": {
      const n = num(p.num), d = num(p.den), g = num(p.group, 1);
      return (
        <div>
          <div className="flex max-w-xl gap-0">
            {Array.from({ length: d }, (_, i) => (
              <div key={i} className={`h-12 min-w-0 flex-1 border-y border-l border-foreground/40 last:border-r ${i < n ? "bg-sky-300" : "bg-card"} ${r && (i + 1) % g === 0 && i + 1 < d ? "!border-r-4 !border-r-sky-900" : ""}`} />
            ))}
          </div>
          <p className="mt-2 text-lg"><Frac n={n} d={d} /> = <Blank show={r}><Frac n={n / g} d={d / g} /></Blank> {r && <span className="text-sm text-muted-foreground">(groups of {g})</span>}</p>
        </div>
      );
    }
    case "factortree": return <FactorTree n={num(p.n, 24)} onTool={onTool} tool={tool} readOnly={readOnly} />;
    case "rainbow": return <Rainbow n={num(p.n, 36)} />;
    case "dissolve": return <Dissolve solute={num(p.solute, 20)} water={num(p.water, 200)} what={str(p.what) || "salt"} r={r} />;
    case "balloon": return <Balloon mass={num(p.mass, 312)} r={r} />;
    case "lifecycle": return <LifeCycle animal={str(p.animal) || "frog"} stages={arr<string>(p.stages).map(str)} r={r} />;
    case "shadow": return <Shadow d={num(p.d, 20)} wall={num(p.wall, 100)} h={num(p.h, 10)} r={r} />;
    case "ladder": return <PrimeLadder n={num(p.n, 60)} r={r} />;
    case "twotrees": return <TwoTrees n={num(p.n, 36)} r={r} />;
    case "border": return <Border L={num(p.L, 25)} W={num(p.W, 10)} p={num(p.p, 2)} r={r} />;
    case "polyfan": return <PolyFan n={num(p.n, 7)} r={r} />;
    case "triangletypes": return <TriangleTypes angle={num(p.angle, 0)} r={r} />;
    case "bricks": return <Bricks a={num(p.a, 36)} b={num(p.b, 60)} />;
    case "hundred": {
      const pc = num(p.percent);
      return (
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid grid-cols-10 gap-px border border-foreground/40 bg-foreground/30" aria-label={`${pc} squares shaded out of 100`}>
            {Array.from({ length: 100 }, (_, i) => <span key={i} className={`h-4 w-4 ${i < Math.floor(pc) ? "bg-sky-400" : i < pc ? "bg-gradient-to-r from-sky-400 from-50% to-card to-50%" : "bg-card"}`} />)}
          </div>
          <p className="text-lg">{fmt(pc)} out of 100 = {fmt(pc)}% = <Blank show={r}><Maths text={`${fmt(pc)}/100`} /> = {fmt(pc / 100)}</Blank></p>
        </div>
      );
    }
    case "lists": {
      const a = num(p.a), b = num(p.b), c = num(p.count, 6), third = p.c != null ? num(p.c) : null;
      // Each list runs one step past the first shared number, so every row ends in the same place.
      const g = (x: number, y: number): number => (y ? g(y, x % y) : x), lcm = (x: number, y: number) => (x && y ? (x * y) / g(x, y) : 0);
      const L = third ? lcm(lcm(a, b), third) : lcm(a, b);
      const len = (n: number) => (L && n ? Math.min(Math.round(L / n) + 1, 25) : c);
      const la = Array.from({ length: len(a) }, (_, i) => a * (i + 1)), lb = Array.from({ length: len(b) }, (_, i) => b * (i + 1));
      const lc = third ? Array.from({ length: len(third) }, (_, i) => third * (i + 1)) : null;
      const common = la.filter((x) => lb.includes(x) && (!lc || lc.includes(x)));
      const Row = ({ n, l }: { n: number; l: number[] }) => <p className="flex flex-wrap items-center gap-1 font-mono"><span className="w-20 text-sm">Every {n}:</span>{l.map((x) => <span key={x} className={`rounded px-2 py-1 ${r && common.includes(x) ? "bg-emerald-200 font-bold" : "bg-card"}`}>{x}</span>)}</p>;
      return <div className="space-y-1"><Row n={a} l={la} /><Row n={b} l={lb} />{lc && third && <Row n={third} l={lc} />}<p className="text-sm">First number in {lc ? "all three" : "both"} lists: <Blank show={r}>{common[0] ?? "keep going"}</Blank></p></div>;
    }
    case "area": {
      const w = num(p.w), h = num(p.h), sw = arr<number>(p.splitW), sh = arr<number>(p.splitH), cut = p.cut as { w: number; h: number } | undefined, hole = p.hole as { w: number; h: number } | undefined, per = !!p.perimeter;
      const S = 260 / Math.max(w, h);
      if (sw.length && sh.length) {
        return (
          <svg viewBox={`0 0 ${w * S + 50} ${h * S + 40}`} width={w * S + 50} className="max-w-full" role="img" aria-label={`Area model, ${w} by ${h}, split into parts`}>
            {sh.map((hh, j) => sw.map((ww, i) => {
              const x = 30 + sw.slice(0, i).reduce((s, v) => s + v, 0) * S, y = 20 + sh.slice(0, j).reduce((s, v) => s + v, 0) * S;
              return <g key={`${i}${j}`}><rect x={x} y={y} width={ww * S} height={hh * S} fill={["#bae6fd", "#fde68a", "#bbf7d0", "#fecaca"][(i + j * 2) % 4]} stroke="currentColor" />
                <text x={x + (ww * S) / 2} y={y + (hh * S) / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor">{r ? `${ww}×${hh}=${ww * hh}` : `${ww}×${hh}`}</text></g>;
            }))}
            {sw.map((ww, i) => <text key={`w${i}`} x={30 + sw.slice(0, i).reduce((s, v) => s + v, 0) * S + (ww * S) / 2} y={14} textAnchor="middle" fontSize={13} fill="currentColor">{ww}</text>)}
            {sh.map((hh, j) => <text key={`h${j}`} x={14} y={20 + sh.slice(0, j).reduce((s, v) => s + v, 0) * S + (hh * S) / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor">{hh}</text>)}
            {r && <text x={30} y={h * S + 38} fontSize={14} fill="currentColor">Total = {fmt(w * h)}</text>}
          </svg>
        );
      }
      return (
        <div>
        <svg viewBox={`0 0 ${w * S + 60} ${h * S + 50}`} width={w * S + 60} className="max-w-full" role="img" aria-label={`Rectangle ${w} by ${h}${cut ? ` with a ${cut.w} by ${cut.h} corner cut out` : ""}${hole ? ` and a ${hole.w} by ${hole.h} hole` : ""}`}>
          <rect x={30} y={20} width={w * S} height={h * S} fill={per ? "none" : "#bae6fd"} stroke={per ? "#0369a1" : "currentColor"} strokeWidth={per ? 4 : 1} />
          {cut && <rect x={30 + (w - cut.w) * S} y={20} width={cut.w * S} height={cut.h * S} fill="white" stroke="currentColor" strokeDasharray="5 4" />}
          {hole && <rect x={30 + ((w - hole.w) / 2) * S} y={20 + ((h - hole.h) / 2) * S} width={hole.w * S} height={hole.h * S} fill="white" stroke="currentColor" strokeDasharray="5 4" />}
          <text x={30 + (w * S) / 2} y={14} textAnchor="middle" fontSize={13} fill="currentColor">{w} cm</text>
          <text x={14} y={20 + (h * S) / 2} textAnchor="middle" fontSize={13} fill="currentColor">{h}</text>
          {per && <text x={30 + (w * S) / 2} y={h * S + 34} textAnchor="middle" fontSize={13} fill="currentColor">{w} cm</text>}
          {per && <text x={w * S + 46} y={20 + (h * S) / 2} textAnchor="middle" fontSize={13} fill="currentColor">{h}</text>}
          {cut && <text x={30 + (w - cut.w / 2) * S} y={20 + (cut.h * S) / 2 + 5} textAnchor="middle" fontSize={12} fill="currentColor">{cut.w} × {cut.h} cut</text>}
          {hole && <text x={30 + (w / 2) * S} y={20 + (h / 2) * S + 5} textAnchor="middle" fontSize={11} fill="currentColor">{hole.w} × {hole.h}</text>}
        </svg>
        <p className="text-lg">{per
          ? <>Perimeter: {w} + {h} + {w} + {h} = <Blank show={r}>{2 * (w + h)}</Blank> cm</>
          : r ? `${w} × ${h} = ${w * h}${cut ? `, take away ${cut.w * cut.h}` : ""}${hole ? `, take away ${hole.w * hole.h}` : ""}${cut || hole ? ` = ${w * h - (cut ? cut.w * cut.h : 0) - (hole ? hole.w * hole.h : 0)}` : ""} cm²`
          : cut || hole ? "Whole rectangle, then take away the pieces cut out." : `Area: ${w} × ${h} = ?`}</p>
        </div>
      );
    }
    case "counters": {
      const red = num(p.red), blue = num(p.blue), green = num(p.green), all = red + blue + green;
      return (
        <div>
          <div className="flex flex-wrap gap-2" aria-label={`${red} red, ${blue} blue${green ? ` and ${green} green` : ""} counters`}>
            {Array.from({ length: red }, (_, i) => <span key={`r${i}`} className="h-8 w-8 rounded-full border-2 border-red-900 bg-red-500" />)}
            {Array.from({ length: blue }, (_, i) => <span key={`b${i}`} className="h-8 w-8 rounded-full border-2 border-blue-900 bg-blue-500" />)}
            {Array.from({ length: green }, (_, i) => <span key={`g${i}`} className="h-8 w-8 rounded-full border-2 border-green-900 bg-green-500" />)}
          </div>
          <p className="mt-2 text-lg">Altogether: <Blank show={r}>{all}</Blank> counters. {red > 0 && <>Red: <Frac n={red} d={all} />. </>}{blue > 0 && <>Blue: <Frac n={blue} d={all} />. </>}{green > 0 && <>Green: <Frac n={green} d={all} />.</>}</p>
        </div>
      );
    }
    case "alphabet": {
      const shift = num(p.shift), word = str(p.word).toUpperCase(), nums = arr<number>(p.numbers);
      const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
      const hi = new Set([...word].map((c) => A.indexOf(c)).concat(nums.map((n) => n - 1)));
      return (
        <div>
          <div className="flex flex-wrap gap-px font-mono text-sm">
            {A.map((c, i) => <span key={c} className={`flex w-7 flex-col items-center border border-border py-1 ${hi.has(i) ? "bg-sky-300 font-bold" : "bg-card"}`}><span>{c}</span><span className="text-[10px] text-muted-foreground">{i + 1}</span></span>)}
          </div>
          {word && !p.sum && <p className="mt-2 font-mono text-lg">{[...word].map((c, i) => <span key={i} className="mr-3">{c} → <Blank show={r}>{A[(A.indexOf(c) + shift + 26) % 26]}</Blank></span>)}</p>}
          {word && !!p.sum && <p className="mt-2 font-mono text-lg">{[...word].map((c, i) => <span key={i}>{i ? " + " : ""}{c} <Blank show={r}>{A.indexOf(c) + 1}</Blank></span>)} = <Blank show={r}>{[...word].reduce((s2, c) => s2 + A.indexOf(c) + 1, 0)}</Blank></p>}
          {nums.length > 0 && <p className="mt-2 font-mono text-lg">{nums.map((n, i) => <span key={i} className="mr-3">{n} → <Blank show={r}>{A[n - 1]}</Blank></span>)}</p>}
        </div>
      );
    }
    case "forces": return <Forces p={p} r={r} />;
    case "flow": {
      const items = arr<string>(p.items).map(str);
      return (
        <div>
          <div className="flex flex-wrap items-center gap-2">{items.map((t, i) => <Box key={i} className={t.includes("?") ? "border-dashed border-sky-500" : ""}><Maths text={t} /></Box>)}</div>
          {str(p.caption) && <p className="mt-2 text-sm">{str(p.caption)}</p>}
        </div>
      );
    }
    case "pic": return <Pic spec={str(p.spec)} />;
    case "phet": {
      // A PhET simulation, shown in a box like the other visuals so it can be recommended, attached and pushed to his screen.
      const slug = str(p.slug).replace(/[^a-z0-9-]/g, "");
      return (
        <div>
          <div className="relative w-full overflow-hidden rounded-md border border-sky-200 bg-white" style={{ aspectRatio: "16 / 10", minHeight: 320 }}>
            <iframe title={`PhET simulation: ${slug}`} src={phetUrl(slug)} className="absolute inset-0 h-full w-full" allow="fullscreen" allowFullScreen />
          </div>
          <a href={phetUrl(slug)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-[36px] items-center text-sm text-sky-900 underline">Open it full screen in a new tab</a>
          <p className="mt-1 text-xs text-sky-900/80">PhET Interactive Simulations, University of Colorado Boulder (CC BY 4.0)</p>
        </div>
      );
    }
    case "scale": {
      // Two rows: what you know, then what you're asked. "÷ then ×" through 1 when it isn't a simple multiple.
      const known = arr<number | string>(p.known).map(Number), ask = num(p.ask), R = str(p.right);
      const one = (u: string, n: number | string) => (Number(n) === 1 ? ({ people: "person", lengths: "length", laps: "lap" } as Record<string, string>)[u] ?? u : u);
      const Lraw = str(p.left);
      if (known.length < 2 || !known[0]) return <p className="text-lg">Add what you know (two amounts) and what you're asked.</p>;
      const per = known[1] / known[0], ans = per * ask, k = ask / known[0];
      const via1 = !Number.isInteger(k) && ask !== 1;
      const Row = ({ l, rr, q }: { l: ReactNode; rr: ReactNode; q?: boolean }) => <tr><td className="border border-border px-4 py-2 text-right">{l} {one(Lraw, typeof l === "string" || typeof l === "number" ? String(l) : "")}</td><td className={`border border-border px-4 py-2 ${q ? "bg-amber-50" : ""}`}>{rr} {R}</td></tr>;
      return (
        <div className="flex flex-wrap items-center gap-4 font-mono text-lg">
          <table aria-label="Ratio table"><tbody>
            <Row l={fmt(known[0])} rr={fmt(known[1])} />
            {via1 && <Row l="1" rr={<Blank show={r}>{fmt(per)}</Blank>} q />}
            <Row l={fmt(ask)} rr={<Blank show={r}>{fmt(ans)}</Blank>} q />
          </tbody></table>
          <p className="text-base">{ask === 1 ? `÷ ${fmt(known[0])}` : via1 ? `÷ ${fmt(known[0])}, then × ${fmt(ask)}` : `× ${fmt(k)}`} on both sides</p>
        </div>
      );
    }
    case "mean": {
      // Bars for each value with a dashed "level them out" line at the mean; or one bar shared into equal parts.
      const ns = arr<number | string>(p.numbers).map(Number).filter((x) => !Number.isNaN(x)), unit = str(p.unit);
      if (ns.length >= 2) {
        const tot = ns.reduce((a2, b2) => a2 + b2, 0), mean = tot / ns.length, max = Math.max(...ns), H = 160, W = Math.min(70, 300 / ns.length);
        const y = (v: number) => 20 + H - (v / max) * H;
        return (
          <div>
            <svg viewBox={`0 0 ${ns.length * (W + 14) + 100} ${H + 50}`} width={ns.length * (W + 14) + 100} className="h-auto max-w-full" role="img" aria-label={`Bars for ${ns.join(", ")}`}>
              {ns.map((v, i) => <g key={i}><rect x={40 + i * (W + 14)} y={y(v)} width={W} height={20 + H - y(v)} fill="#7dd3fc" stroke="currentColor" />
                <text x={40 + i * (W + 14) + W / 2} y={y(v) - 6} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">{fmt(v)}</text></g>)}
              <line x1={30} y1={20 + H} x2={ns.length * (W + 14) + 46} y2={20 + H} stroke="currentColor" />
              {r && p.mode !== "total" && <g><line x1={30} y1={y(mean)} x2={ns.length * (W + 14) + 46} y2={y(mean)} stroke="#b45309" strokeWidth={3} strokeDasharray="8 5" />
                <text x={ns.length * (W + 14) + 50} y={y(mean) + 5} fontSize={15} fontWeight={700} fill="#b45309">{fmt(mean)}</text></g>}
            </svg>
            <p className="font-mono text-lg">Total: {ns.map(fmt).join(" + ")} = <Blank show={r}>{fmt(tot)}{unit ? ` ${unit}` : ""}</Blank></p>
            {p.mode !== "total" && <p className="font-mono text-lg">Level them out: <Blank show={r}>{fmt(tot)}</Blank> ÷ {ns.length} = <Blank show={r}>{fmt(mean)}{unit ? ` ${unit}` : ""}</Blank></p>}
          </div>
        );
      }
      const t = num(p.total), c = Math.max(1, Math.min(num(p.count, 2), 12));
      return (
        <div className="max-w-xl">
          <p className="mb-1 text-center text-sm">Total: {fmt(t)}{unit ? ` ${unit}` : ""}</p>
          <div className="flex">{Array.from({ length: c }, (_, i) => <div key={i} className="flex h-12 flex-1 items-center justify-center border border-foreground/60 bg-sky-200 text-sm"><Blank show={r}>{fmt(t / c)}</Blank></div>)}</div>
          <p className="mt-1 font-mono text-lg">{fmt(t)} ÷ {c} = <Blank show={r}>{fmt(t / c)}{unit ? ` ${unit}` : ""}</Blank></p>
        </div>
      );
    }
    case "sequence": {
      const ts = arr<number | string>(p.terms).map(Number).filter((x) => !Number.isNaN(x));
      const gaps = ts.slice(1).map((x, i) => x - ts[i]);
      return (
        <div className="font-mono text-lg">
          <div className="flex flex-wrap items-end gap-1">
            {ts.map((t, i) => <span key={i} className="flex items-end gap-1"><Box>{fmt(t)}</Box>{i < ts.length - 1 && <span className="flex flex-col items-center px-1 text-sm text-sky-800"><span>{gaps[i] >= 0 ? "+" : "−"}{fmt(Math.abs(gaps[i]))}</span><span aria-hidden>→</span></span>}</span>)}
            <span className="flex flex-col items-center px-1 text-sm text-sky-800"><span>?</span><span aria-hidden>→</span></span><Box className="border-dashed border-sky-500">?</Box>
          </div>
          <p className="mt-2 text-sm font-sans">Look at the gaps. Do they stay the same, grow, or follow a pattern?{p.nth ? ` Keep going to term ${num(p.nth)}.` : ""}</p>
        </div>
      );
    }
    case "note":
    default: {
      const lines = arr<string>(p.lines).map(str);
      return <ul className="space-y-1">{(lines.length ? lines : [str(p.text)]).map((l, i) => <li key={i} className="text-lg"><Maths text={l} /></li>)}</ul>;
    }
  }
}

/** A triangle drawn to scale from two angles; the third shows as "?" until the working is shown. Angles always add to 180°. */
function Triangle({ a, b, r }: { a: number; b: number; r: boolean }) {
  const ok = a > 0 && b > 0 && a + b < 180;
  const c = 180 - a - b;
  if (!ok) return <p className="text-lg">Two angles of a triangle must add to less than 180°. {a}° + {b}° = {a + b}°.</p>;
  const rad = (d: number) => (d * Math.PI) / 180;
  // Base from (0,0) to (1,0); the top from the left angle and the law of sines.
  const side = Math.sin(rad(b)) / Math.sin(rad(c));
  const top = { x: side * Math.cos(rad(a)), y: side * Math.sin(rad(a)) };
  const xs = [0, 1, top.x], ys = [0, 0, top.y];
  const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
  const S = Math.min(300 / (maxX - minX), 170 / maxY), W = 340, H = maxY * S + 60;
  const pt = (x: number, y: number) => [20 + (x - minX) * S, H - 30 - y * S] as const;
  const [A, B, C] = [pt(0, 0), pt(1, 0), pt(top.x, top.y)];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} className="h-auto max-w-full" role="img" aria-label={`Triangle with angles ${a}°, ${b}° and an unknown angle`}>
        <polygon points={[A, B, C].map((q) => q.join(",")).join(" ")} fill="#bae6fd" stroke="currentColor" strokeWidth={2} />
        <text x={A[0] + 26} y={A[1] - 8} fontSize={15} fontWeight={600} fill="currentColor">{fmt(a)}°</text>
        <text x={B[0] - 26} y={B[1] - 8} fontSize={15} fontWeight={600} textAnchor="end" fill="currentColor">{fmt(b)}°</text>
        <text x={C[0]} y={C[1] + 30} fontSize={15} fontWeight={700} textAnchor="middle" fill={r ? "#065f46" : "#0369a1"}>{r ? `${fmt(c)}°` : "?"}</text>
      </svg>
      <p className="text-lg">{fmt(a)}° + {fmt(b)}° + <Blank show={r}>{fmt(c)}°</Blank> = 180°</p>
      <p className="text-sm text-muted-foreground">The three angles in any triangle add up to 180°.</p>
    </div>
  );
}

/** Zoom slider: from the beaker you see, down to the particles you can't. The salt is still there, in the gaps. */
function ZoomParticles({ what }: { what: string }) {
  const [z, setZ] = useState(0);
  const water = useMemo(() => { const out: [number, number][] = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) out.push([18 + x * 26 + (y % 2) * 13, 18 + y * 24]); return out; }, []);
  const salt = useMemo(() => [[44, 30], [109, 54], [174, 30], [70, 102], [148, 78], [200, 126], [31, 126], [122, 126]] as [number, number][], []);
  const level = z < 34 ? 0 : z < 67 ? 1 : 2;
  return (
    <div className="mt-3 rounded-lg border bg-card p-3">
      <label className="block text-sm font-medium">🔍 Zoom in on the salty water
        <input type="range" min={0} max={100} value={z} onChange={(e) => setZ(Number(e.target.value))} className="mt-1 block w-full max-w-sm" aria-valuetext={["What you can see", "A drop, magnified", "The particles"][level]} />
      </label>
      <svg viewBox="0 0 250 150" className="mt-2 h-auto w-full max-w-[300px]" role="img" aria-label={["Clear water: the salt can't be seen", "Magnified: still nothing visible", `Particles: tiny ${what} particles sit in the gaps between the water particles`][level]}>
        <rect x="0" y="0" width="250" height="150" rx="8" fill="#e0f2fe" />
        {level === 0 && <text x="125" y="80" textAnchor="middle" fontSize={13} fill="#475569">Looks like plain water…</text>}
        {level === 1 && <><circle cx="125" cy="75" r="55" fill="#bae6fd" stroke="#0369a1" strokeWidth={2} /><text x="125" y="80" textAnchor="middle" fontSize={12} fill="#475569">Still nothing to see…</text></>}
        {level === 2 && <>
          {water.map(([x, y], i) => <circle key={`w${i}`} cx={x} cy={y} r={10} fill="#38bdf8" opacity={0.75} />)}
          {salt.map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={5} fill="#fff" stroke="#334155" strokeWidth={1.5} />)}
        </>}
      </svg>
      {level === 2 && <p className="text-sm"><span className="inline-block h-3 w-3 rounded-full bg-sky-400 align-middle" /> water particles · <span className="inline-block h-3 w-3 rounded-full border border-slate-700 bg-white align-middle" /> {what} particles, still there</p>}
    </div>
  );
}

/** Before and after on a scale: the solid disappears into the water, but the reading doesn't change. */
function Dissolve({ solute, water, what, r }: { solute: number; water: number; what: string; r: boolean }) {
  const dots = Array.from({ length: 26 }, (_, i) => [24 + ((i * 37) % 92), 52 + ((i * 53) % 58)] as const);
  const Beaker = ({ after }: { after: boolean }) => (
    <svg viewBox="0 0 160 170" className="h-auto w-full max-w-[170px]" role="img" aria-label={after ? `${what} dissolved in the water` : `${what} next to a beaker of water`}>
      <rect x="18" y="40" width="104" height="76" rx="4" fill="#bae6fd" opacity={0.7} />
      <path d="M14,20 L14,118 Q14,124 20,124 L120,124 Q126,124 126,118 L126,20" fill="none" stroke="currentColor" strokeWidth={2.5} />
      {after ? dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill="#f8fafc" stroke="#64748b" strokeWidth={0.8} />)
        : <path d="M132,124 L146,104 L158,124 Z" fill="#f8fafc" stroke="#64748b" strokeWidth={1.5} />}
      <rect x="4" y="128" width="154" height="10" rx="3" fill="#94a3b8" />
      <rect x="40" y="142" width="80" height="24" rx="4" fill="#0f172a" />
      <text x="80" y="159" textAnchor="middle" fontSize={14} fontWeight={700} fill="#4ade80">{after && !r ? "? g" : `${fmt(solute + water)} g`}</text>
    </svg>
  );
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 text-center">
        <div><Beaker after={false} /><p className="text-sm">Before: {fmt(water)} g water + {fmt(solute)} g {what}</p></div>
        <div><Beaker after /><p className="text-sm">After stirring: the {what} has vanished…</p></div>
      </div>
      <ZoomParticles what={what} />
      <p className="mt-2 text-lg">{fmt(water)} g + {fmt(solute)} g = <Blank show={r}>{fmt(water + solute)} g</Blank></p>
      <p className="text-sm text-muted-foreground">Dissolved means broken into bits too small to see, spread between the water particles. Nothing is lost, so the mass stays the same. Evaporate the water and the {what} comes back.</p>
    </div>
  );
}

/** Vinegar and bicarbonate sealed under a balloon: a new gas is made, the balloon fills, but nothing escapes. */
function Balloon({ mass, r }: { mass: number; r: boolean }) {
  const Scene = ({ after }: { after: boolean }) => (
    <svg viewBox="0 0 160 200" className="h-auto w-full max-w-[170px]" role="img" aria-label={after ? "balloon blown up on the bottle" : "flat balloon on the bottle"}>
      {after ? <ellipse cx="80" cy="34" rx="30" ry="32" fill="#fda4af" stroke="#be123c" strokeWidth={2} /> : <path d="M72,62 Q80,40 88,62" fill="#fda4af" stroke="#be123c" strokeWidth={2} />}
      <rect x="72" y="60" width="16" height="12" fill="#fda4af" stroke="#be123c" strokeWidth={1.5} />
      <path d="M72,72 L72,90 L50,110 L50,160 L110,160 L110,110 L88,90 L88,72" fill="#e0f2fe" stroke="currentColor" strokeWidth={2.5} />
      <rect x="52" y="128" width="56" height="30" fill="#fde68a" opacity={0.8} />
      {after && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={58 + i * 9} cy={122 - (i % 3) * 6} r={2.5} fill="#fff" stroke="#a16207" strokeWidth={0.8} />)}
      <rect x="20" y="164" width="120" height="8" rx="3" fill="#94a3b8" />
      <rect x="45" y="176" width="70" height="22" rx="4" fill="#0f172a" />
      <text x="80" y="192" textAnchor="middle" fontSize={14} fontWeight={700} fill="#4ade80">{after && !r ? "? g" : `${fmt(mass)} g`}</text>
    </svg>
  );
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 text-center">
        <div><Scene after={false} /><p className="text-sm">Before: vinegar + bicarbonate of soda, sealed</p></div>
        <div><Scene after /><p className="text-sm">After the fizzing: the balloon has filled</p></div>
      </div>
      <p className="mt-2 text-lg">Mass after = <Blank show={r}>{fmt(mass)} g, the same</Blank></p>
      <p className="text-sm text-muted-foreground">The fizz is a new gas (carbon dioxide) made by the reaction, so the change is irreversible. It's trapped in the balloon, so nothing leaves and the mass stays the same. Take the balloon off and the gas escapes: then the mass goes down.</p>
    </div>
  );
}

/** Stages round a circle with arrows, so the cycle starts again. The last stage stays hidden until revealed. */
function LifeCycle({ animal, stages, r }: { animal: string; stages: string[]; r: boolean }) {
  const n = Math.max(stages.length, 1), R = 122, cx = 190, cy = 150;
  const at = (i: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const; };
  return (
    <div>
      <svg viewBox="0 0 380 310" className="h-auto w-full max-w-[400px]" role="img" aria-label={`Life cycle of a ${animal}: ${stages.join(", then ")}, then back to the start.`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#cbd5e1" strokeWidth={3} strokeDasharray="6 6" />
        {stages.map((_, i) => { const [x1, y1] = at(i + 0.5); const deg = ((i + 0.5) * 360) / n; return <text key={`a${i}`} x={x1} y={y1 + 6} textAnchor="middle" fontSize={20} fill="#64748b" transform={`rotate(${deg} ${x1} ${y1})`}>➜</text>; })}
        {stages.map((s, i) => {
          const [x, y] = at(i); const hide = i === n - 1 && !r;
          return <g key={i}><rect x={x - 56} y={y - 17} width={112} height={34} rx={17} fill={hide ? "#f1f5f9" : "#dcfce7"} stroke={hide ? "#94a3b8" : "#15803d"} strokeWidth={2} strokeDasharray={hide ? "4 3" : undefined} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">{hide ? "?" : s}</text></g>;
        })}
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">{animal}</text>
      </svg>
      <p className="text-sm text-muted-foreground">It's a cycle: the adult lays eggs, and it all starts again.</p>
    </div>
  );
}

/** A torch, a puppet and the wall. Move the puppet closer to the torch and the shadow grows. */
function Shadow({ d, wall, h, r }: { d: number; wall: number; h: number; r: boolean }) {
  const ok = d > 0 && wall > d;
  if (!ok) return <p className="text-lg">The puppet has to be between the torch and the wall.</p>;
  const sh = (h * wall) / d, W = 340, H = 220, sx = 300 / wall, base = 200, ty = 120;
  const px = 20 + d * sx, wx = 20 + wall * sx, sc = Math.min(1, 170 / Math.max(sh, h)) * 1.0;
  const pTop = ty - (h * sc) / 2, pBot = ty + (h * sc) / 2;
  const wTop = ty - (sh * sc) / 2, wBot = ty + (sh * sc) / 2;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[380px]" role="img" aria-label={`Torch, puppet ${d} cm away, wall ${wall} cm away`}>
        <polygon points={`20,${ty} ${wx},${Math.max(10, wTop - 20)} ${wx},${Math.min(base, wBot + 20)}`} fill="#fef9c3" />
        <line x1={20} y1={ty} x2={wx} y2={wTop} stroke="#ca8a04" strokeWidth={1.5} />
        <line x1={20} y1={ty} x2={wx} y2={wBot} stroke="#ca8a04" strokeWidth={1.5} />
        <rect x={wx - 4} y={wTop} width={8} height={wBot - wTop} fill={r ? "#334155" : "#94a3b8"} />
        <line x1={wx + 4} y1={6} x2={wx + 4} y2={base} stroke="currentColor" strokeWidth={3} />
        <rect x={px - 3} y={pTop} width={6} height={pBot - pTop} fill="#b91c1c" />
        <rect x={6} y={ty - 8} width={16} height={16} rx={3} fill="#facc15" stroke="#a16207" />
        <text x={14} y={base + 14} textAnchor="middle" fontSize={12} fill="currentColor">torch</text>
        <text x={px} y={base + 14} textAnchor="middle" fontSize={12} fill="currentColor">puppet {fmt(d)} cm</text>
        <text x={wx - 2} y={base + 14} textAnchor="end" fontSize={12} fill="currentColor">wall {fmt(wall)} cm</text>
      </svg>
      <p className="text-lg">Shadow height: <Blank show={r}>{fmt(Math.round(sh * 10) / 10)} cm</Blank> (puppet {fmt(h)} cm)</p>
      <p className="text-sm text-muted-foreground">Light travels in straight lines. The closer the puppet is to the torch, the more light it blocks, so the shadow is bigger. Use "Change the numbers" to move it.</p>
    </div>
  );
}

/** Short-division ladder: keep dividing by the smallest prime that goes in. The primes down the side multiply back to the number. */
function PrimeLadder({ n, r }: { n: number; r: boolean }) {
  const steps = useMemo(() => {
    const out: { p: number; v: number }[] = []; let v = Math.max(2, Math.floor(n));
    for (let p = 2; v > 1 && out.length < 20;) { if (v % p === 0) { out.push({ p, v }); v /= p; } else p = p === 2 ? 3 : p + 2; }
    return out;
  }, [n]);
  const [k, setK] = useState(0);
  const shown = r ? steps.length : k;
  const primes = steps.slice(0, shown).map((x) => x.p);
  const tried = (v: number, p: number) => [2, 3, 5, 7, 11, 13].filter((q) => q < p && v % q !== 0);
  return (
    <div>
      <div className="flex flex-wrap items-start gap-6">
        <table className="text-2xl tabular-nums" aria-label={`Prime ladder for ${n}`}>
          <tbody>
            {steps.slice(0, shown).map((x, i) => (
              <tr key={i}><td className="border-r-2 border-foreground pr-3 text-right font-semibold text-primary">{x.p}</td><td className="pl-3">{fmt(x.v)}</td>
                <td className="pl-4 text-sm text-muted-foreground">{tried(x.v, x.p).length ? `${tried(x.v, x.p).join(", ")} ${tried(x.v, x.p).length === 1 ? "doesn't" : "don't"} go in, ` : ""}{fmt(x.v)} ÷ {x.p} = {fmt(x.v / x.p)}</td></tr>
            ))}
            <tr><td className="border-r-2 border-foreground pr-3" /><td className="pl-3">{shown === steps.length ? "1" : fmt(steps[shown]?.v ?? 1)}</td><td /></tr>
          </tbody>
        </table>
        <div className="text-lg">
          {shown < steps.length && !r && <button type="button" className="min-h-[44px] rounded-md bg-primary px-4 font-medium text-primary-foreground" onClick={() => setK(k + 1)}>Next: smallest prime that goes into {fmt(steps[shown].v)}?</button>}
          {shown === steps.length && <p>{fmt(n)} = <span className="font-semibold">{primes.join(" × ")}</span></p>}
          {k > 0 && !r && <button type="button" className="ml-2 mt-2 min-h-[44px] rounded-md border border-border px-3 text-sm" onClick={() => setK(0)}>Start again</button>}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Always try the smallest prime first: 2, then 3, then 5, then 7. When you reach 1, the primes down the left are the answer. The same primes come out every time, however you split the number.</p>
    </div>
  );
}

/** Two different factor trees for the same number, drawn as real trees and split one step at a time:
 *  the left one always splits off the smallest prime, the right one splits into the closest pair.
 *  The point he should see: however you start, every tree ends with the same green primes. */
type TT = { n: number; kids?: [TT, TT] };
function growTree(n: number, how: "small" | "pair"): TT {
  if (n < 4 || primeFactors(n).length === 1) return { n };
  let a = 2;
  if (how === "small") { while (n % a) a++; }
  else { for (let d = Math.floor(Math.sqrt(n)); d >= 2; d--) if (n % d === 0) { a = d; break; } }
  return { n, kids: [growTree(a, how), growTree(n / a, how)] };
}
function TwoTrees({ n, r }: { n: number; r: boolean }) {
  const N = Math.max(4, Math.floor(n));
  const trees = useMemo(() => [growTree(N, "small"), growTree(N, "pair")], [N]);
  const same = JSON.stringify(trees[0]) === JSON.stringify(trees[1]);
  const depth = (t: TT): number => (t.kids ? 1 + Math.max(depth(t.kids[0]), depth(t.kids[1])) : 0);
  const maxD = Math.max(depth(trees[0]), depth(trees[1]));
  const [k, setK] = useState(0);
  const shown = r ? maxD : k;
  const primes = primeFactors(N);
  function draw(t: TT, title: string) {
    const nodes: { x: number; y: number; n: number; d: number }[] = []; const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    let leaf = 0;
    const place = (u: TT, d: number): number => {
      if (!u.kids || d >= shown) { const x = leaf++ * 54 + 30; nodes.push({ x, y: d * 70 + 30, n: u.n, d }); return x; }
      const xa = place(u.kids[0], d + 1), xb = place(u.kids[1], d + 1), x = (xa + xb) / 2;
      nodes.push({ x, y: d * 70 + 30, n: u.n, d });
      lines.push({ x1: x, y1: d * 70 + 48, x2: xa, y2: d * 70 + 82 }, { x1: x, y1: d * 70 + 48, x2: xb, y2: d * 70 + 82 });
      return x;
    };
    place(t, 0);
    const w = Math.max(leaf * 54 + 6, 120), h = Math.min(shown, depth(t)) * 70 + 62;
    return (
      <figure className="min-w-0">
        <figcaption className="mb-1 text-sm font-medium">{title}</figcaption>
        <svg viewBox={`0 0 ${w} ${h}`} width={w} className="h-auto max-w-full" role="img" aria-label={`${title}: a factor tree for ${N}`}>
          {lines.map((l, i) => <line key={i} {...l} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />)}
          {nodes.map((u, i) => { const p = isPrime(u.n); return (
            <g key={i}>
              <circle cx={u.x} cy={u.y} r={20} fill={p ? "#d1fae5" : "#fff"} stroke={p ? "#059669" : "#94a3b8"} strokeWidth={2.5} />
              <text x={u.x} y={u.y + 6} textAnchor="middle" fontSize={u.n > 99 ? 14 : 17} fontWeight={700} fill={p ? "#064e3b" : "currentColor"}>{u.n}</text>
            </g>); })}
        </svg>
      </figure>
    );
  }
  return (
    <div>
      <div className="flex flex-wrap items-start gap-8 overflow-x-auto">
        {draw(trees[0], same ? `Factor tree for ${N}` : "Start with the smallest prime")}
        {!same && draw(trees[1], "Start with any pair")}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-lg">
        {shown < maxD && !r && <button type="button" className="min-h-[44px] rounded-md bg-primary px-4 font-medium text-primary-foreground" onClick={() => setK(k + 1)}>Split the next layer</button>}
        {k > 0 && !r && <button type="button" className="min-h-[44px] rounded-md border border-border px-3 text-sm" onClick={() => setK(0)}>Start again</button>}
        {shown >= maxD && <p>{same ? "" : "Both trees end the same: "}{N} = <span className="font-semibold text-emerald-800">{primes.join(" × ")}</span></p>}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Split a number into two that multiply to make it. A prime can't be split, so it turns green and stops. Keep going until every branch ends in green. However you start, you always end with the same green primes.</p>
    </div>
  );
}

/** A path round a pool: the outside rectangle is the pool plus the path on BOTH sides. Path area = outside − pool. */
function Border({ L, W, p, r }: { L: number; W: number; p: number; r: boolean }) {
  const OL = L + 2 * p, OW = W + 2 * p;
  const sc = Math.min(300 / OL, 170 / OW), ox = 30, oy = 20;
  const X = (v: number) => ox + v * sc, Y = (v: number) => oy + v * sc;
  return (
    <div>
      <svg viewBox={`0 0 ${OL * sc + 70} ${OW * sc + 60}`} className="h-auto w-full max-w-[420px]" role="img" aria-label={`A ${L} by ${W} metre pool with a ${p} metre path all round, making a ${OL} by ${OW} metre rectangle`}>
        <rect x={X(0)} y={Y(0)} width={OL * sc} height={OW * sc} fill="#e7e5e4" stroke="#57534e" strokeWidth={2} />
        <rect x={X(p)} y={Y(p)} width={L * sc} height={W * sc} fill="#7dd3fc" stroke="#0369a1" strokeWidth={2} />
        <text x={X(p + L / 2)} y={Y(p + W / 2) + 5} textAnchor="middle" fontSize={14} fill="#0c4a6e">pool {fmt(L)} × {fmt(W)}</text>
        {/* path width on both ends */}
        <text x={X(p / 2)} y={Y(OW / 2) + 4} textAnchor="middle" fontSize={12} fill="#b91c1c" fontWeight={700}>{fmt(p)}</text>
        <text x={X(OL - p / 2)} y={Y(OW / 2) + 4} textAnchor="middle" fontSize={12} fill="#b91c1c" fontWeight={700}>{fmt(p)}</text>
        <text x={X(OL / 2)} y={Y(p / 2) + 4} textAnchor="middle" fontSize={12} fill="#b91c1c" fontWeight={700}>{fmt(p)}</text>
        <text x={X(OL / 2)} y={Y(OW - p / 2) + 4} textAnchor="middle" fontSize={12} fill="#b91c1c" fontWeight={700}>{fmt(p)}</text>
        <text x={X(OL / 2)} y={Y(OW) + 22} textAnchor="middle" fontSize={13} fill="currentColor">{fmt(p)} + {fmt(L)} + {fmt(p)} = {r ? fmt(OL) : "?"}</text>
        <text x={X(OL) + 8} y={Y(OW / 2)} fontSize={13} fill="currentColor" transform={`rotate(90 ${X(OL) + 8} ${Y(OW / 2)})`} textAnchor="middle">{fmt(p)} + {fmt(W)} + {fmt(p)} = {r ? fmt(OW) : "?"}</text>
      </svg>
      <p className="mt-2 text-lg">Whole thing: <Blank show={r}>{fmt(OL)} × {fmt(OW)} = {fmt(OL * OW)} m²</Blank></p>
      <p className="text-lg">Pool: {fmt(L)} × {fmt(W)} = {fmt(L * W)} m²</p>
      <p className="text-lg font-semibold">Path = whole − pool = <Blank show={r}>{fmt(OL * OW - L * W)} m²</Blank></p>
      <p className="text-sm text-muted-foreground">The trap: the path is on BOTH ends, so add {fmt(p)} twice to each side ({fmt(2 * p)} in all), not once.</p>
    </div>
  );
}

type Pt = readonly [number, number];
/** Little red marks across a side, for "these sides are equal". */
function Ticks({ a, b }: { a: Pt; b: Pt }) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), px = (-(b[1] - a[1]) / L) * 6, py = ((b[0] - a[0]) / L) * 6;
  return <line x1={mx - px} y1={my - py} x2={mx + px} y2={my + py} stroke="#b91c1c" strokeWidth={2.5} />;
}
/** An arc inside a corner, for "these angles are equal". */
function Arc({ v, a, b, rad = 16 }: { v: Pt; a: Pt; b: Pt; rad?: number }) {
  const u = (p: Pt) => { const L = Math.hypot(p[0] - v[0], p[1] - v[1]); return [v[0] + ((p[0] - v[0]) / L) * rad, v[1] + ((p[1] - v[1]) / L) * rad] as const; };
  const [s, e] = [u(a), u(b)];
  const cross = (a[0] - v[0]) * (b[1] - v[1]) - (a[1] - v[1]) * (b[0] - v[0]);
  return <path d={`M${s[0]},${s[1]} A${rad},${rad} 0 0 ${cross > 0 ? 1 : 0} ${e[0]},${e[1]}`} fill="none" stroke="#1d4ed8" strokeWidth={2.5} />;
}

/** Notes card: the four kinds of triangle, with equal sides (red ticks) and equal angles (blue arcs) always in pairs. */
function TriangleTypes({ angle, r }: { angle: number; r: boolean }) {
  const kinds: { name: string; p: [Pt, Pt, Pt]; sides: [number, number][]; arcs: number[]; right?: boolean; rule: string; hook: string }[] = [
    { name: "Equilateral", p: [[15, 100], [115, 100], [65, 13.4]], sides: [[0, 1], [1, 2], [2, 0]], arcs: [0, 1, 2], rule: "3 equal sides, 3 equal angles (all 60°)", hook: "equi = equal" },
    { name: "Isosceles", p: [[30, 100], [100, 100], [65, 10]], sides: [[1, 2], [2, 0]], arcs: [0, 1], rule: "2 equal sides, 2 equal angles", hook: "iso = same" },
    { name: "Scalene", p: [[10, 100], [120, 100], [40, 30]], sides: [], arcs: [], rule: "no equal sides, no equal angles", hook: "all different" },
    { name: "Right-angled", p: [[20, 100], [115, 100], [20, 25]], sides: [], arcs: [], right: true, rule: "one angle is exactly 90°", hook: "square corner" },
  ];
  const base = angle > 0 && angle < 180 ? angle : 0;
  const odd = base ? (180 - base) / 2 : 0, other = base ? 180 - 2 * base : 0;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kinds.map((k) => (
          <div key={k.name} className="rounded-lg border bg-card p-2 text-center">
            <svg viewBox="0 0 130 112" className="mx-auto h-auto w-full max-w-[150px]" role="img" aria-label={`${k.name} triangle`}>
              <polygon points={k.p.map((q) => q.join(",")).join(" ")} fill="#e0f2fe" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
              {k.sides.map(([i, j]) => <Ticks key={`${i}${j}`} a={k.p[i]} b={k.p[j]} />)}
              {k.arcs.map((i) => <Arc key={i} v={k.p[i]} a={k.p[(i + 1) % 3]} b={k.p[(i + 2) % 3]} />)}
              {k.right && <polyline points="20,86 34,86 34,100" fill="none" stroke="#b91c1c" strokeWidth={2.5} />}
            </svg>
            <p className="font-semibold">{k.name}</p>
            <p className="text-sm">{k.rule}</p>
            <p className="text-xs text-muted-foreground">{k.hook}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-lg"><span className="text-red-700">Equal sides</span> and <span className="text-blue-700">equal angles</span> come in pairs: the equal angles sit at the ends of the side that isn't marked.</p>
      <p className="text-sm text-muted-foreground">A right-angled triangle can also be isosceles (90°, 45°, 45°) or scalene.</p>
      {base > 0 && (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-lg">
          <p className="font-semibold">An isosceles triangle has an angle of {fmt(base)}°. Two answers!</p>
          <p>1. {fmt(base)}° is the odd one out: the equal pair share {fmt(180 - base)}°, so each is <Blank show={r}>{fmt(odd)}°</Blank>.</p>
          <p>2. {fmt(base)}° is one of the equal pair: {fmt(base)}° + {fmt(base)}° = {fmt(2 * base)}°, so the odd one is <Blank show={r}>{other > 0 ? `${fmt(other)}°` : "impossible (over 180°)"}</Blank>.</p>
        </div>
      )}
    </div>
  );
}

/** Any polygon cut into triangles from one corner. The cuts and the sum only show on reveal, so he can predict first. */
function PolyFan({ n: raw, r }: { n: number; r: boolean }) {
  const n = Math.max(3, Math.min(10, Math.round(raw))), R = 92;
  const pt = (i: number): Pt => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [100 + R * Math.cos(a), 100 + R * Math.sin(a)]; };
  const pts = Array.from({ length: n }, (_, i) => pt(i)), fills = ["#e0f2fe", "#fef3c7", "#dcfce7"];
  const j = (ps: Pt[]) => ps.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ");
  return (
    <div>
      <svg viewBox="0 0 200 200" className="mx-auto h-auto w-full max-w-[260px]" role="img" aria-label={r ? `A ${n}-sided polygon cut into ${n - 2} triangles from one corner` : `A ${n}-sided polygon with one corner marked`}>
        {r && Array.from({ length: n - 2 }, (_, i) => <polygon key={i} points={j([pts[0], pts[i + 1], pts[i + 2]])} fill={fills[i % 3]} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />)}
        <polygon points={j(pts)} fill={r ? "none" : "#e0f2fe"} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
        <circle cx={pts[0][0]} cy={pts[0][1]} r={5} fill="#b91c1c" />
      </svg>
      <p className="mt-2 text-lg">{n} sides. Cut from the red corner: <Blank show={r}>{n - 2}</Blank> triangle{n === 3 ? "" : "s"}.</p>
      <p className="text-lg">Angles: <Blank show={r}>{n - 2} × 180° = {fmt((n - 2) * 180)}°</Blank></p>
    </div>
  );
}

function NumberLine({ p, r }: { p: P; r: boolean }) {
  const start = num(p.start), end = num(p.end), step = num(p.step, 1) || 1, vertical = !!p.vertical;
  const marks = arr<{ at: number; label: string } | number>(p.marks).map((m) => (typeof m === "object" ? m : { at: Number(m), label: fmt(Number(m)) }));
  const gap = arr<number>(p.gap), find = arr<number>(p.find);
  const ticks: number[] = []; for (let v = start; v <= end + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  // Label every tick when there's room; otherwise round ones (every 5th step) and the two ends.
  const roomy = vertical ? ticks.length <= 18 : ticks.length <= 8;
  const showLab = (t: number, i: number) => roomy || i === 0 || i === ticks.length - 1 || Math.abs(Math.round((t - start) / step) % 5) === 0;
  const lab = (t: number) => (t < 0 ? `−${fmt(-t)}` : fmt(t));
  const zero = start < 0 && end > 0;
  const note = gap.length === 2
    ? (r ? `${fmt(Math.abs(gap[1] - gap[0]))} apart${zero ? `: ${fmt(Math.abs(gap[0]))} up to zero, then ${fmt(Math.abs(gap[1]))} more` : ""}` : "How far apart are they?")
    : find.length === 2 ? (r ? `Nearer ${fmt(Math.abs((marks[0]?.at ?? 0) - find[0]) < Math.abs((marks[0]?.at ?? 0) - find[1]) ? find[0] : find[1])}` : `Is it nearer ${fmt(find[0])} or ${fmt(find[1])}?`) : "";
  if (vertical) {
    // A thermometer: bottom to top, numbers on the left, marks labelled on the right. Text stays upright.
    const H = 360, top = 16, pos = (v: number) => top + H - ((v - start) / (end - start)) * H;
    return (
      <div>
        <svg viewBox={`0 0 300 ${H + 2 * top}`} width={300} className="h-auto max-w-full" role="img" aria-label={`Vertical number line from ${lab(start)} to ${lab(end)}`}>
          <line x1={70} y1={pos(start)} x2={70} y2={pos(end)} stroke="currentColor" strokeWidth={3} />
          {ticks.map((t, i) => <g key={t}><line x1={62} y1={pos(t)} x2={78} y2={pos(t)} stroke="currentColor" strokeWidth={t === 0 ? 4 : 1.5} />
            {showLab(t, i) || t === 0 ? <text x={54} y={pos(t) + 6} textAnchor="end" fontSize={17} fill="currentColor" fontWeight={t === 0 ? 700 : 400}>{lab(t)}</text> : null}</g>)}
          {gap.length === 2 && <path d={`M100,${pos(gap[0])} H112 V${pos(gap[1])} H100`} fill="none" stroke="#b45309" strokeWidth={3} />}
          {marks.map((m, i) => <g key={i}><circle cx={70} cy={pos(m.at)} r={8} fill="#0284c7" /><text x={124} y={pos(m.at) + 6} fontSize={17} fontWeight={600} fill="currentColor">{m.label}</text></g>)}
        </svg>
        {note && <p className="mt-1 text-lg font-medium text-amber-800">{note}</p>}
      </div>
    );
  }
  const L = 330, pad = 34, pos = (v: number) => pad + ((v - start) / (end - start)) * L;
  return (
    <div>
      <svg viewBox={`0 0 ${L + 2 * pad} 150`} width={L + 2 * pad} className="h-auto max-w-full" role="img" aria-label={`Number line from ${lab(start)} to ${lab(end)}`}>
        <line x1={pad} y1={86} x2={pad + L} y2={86} stroke="currentColor" strokeWidth={3} />
        {ticks.map((t, i) => <g key={t}><line x1={pos(t)} y1={78} x2={pos(t)} y2={94} stroke="currentColor" strokeWidth={t === 0 ? 4 : 1.5} />
          {showLab(t, i) || t === 0 ? <text x={pos(t)} y={120} textAnchor="middle" fontSize={15} fill="currentColor">{lab(t)}</text> : null}</g>)}
        {gap.length === 2 && <path d={`M${pos(gap[0])},134 V142 H${pos(gap[1])} V134`} fill="none" stroke="#b45309" strokeWidth={3} />}
        {marks.map((m, i) => <g key={i}><circle cx={pos(m.at)} cy={86} r={8} fill="#0284c7" />
          {marks.length > 1 && <line x1={pos(m.at)} y1={86} x2={pos(m.at)} y2={22 + (i % 3) * 20} stroke="#0284c7" strokeWidth={1} strokeDasharray="2 2" />}
          <text x={Math.min(Math.max(pos(m.at), 40), L + 2 * pad - 40)} y={18 + (i % 3) * 20} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">{m.label}</text></g>)}
      </svg>
      {note && <p className="mt-1 text-lg font-medium text-amber-800">{note}</p>}
    </div>
  );
}

const primeFactors = (n: number) => { const f: number[] = []; let x = n; for (let d = 2; d * d <= x; d++) while (x % d === 0) { f.push(d); x /= d; } if (x > 1) f.push(x); return f; };
const isPrime = (n: number) => n > 1 && primeFactors(n).length === 1;

function Venn({ a, b, r }: { a: number; b: number; r: boolean }) {
  const fa = primeFactors(a), fb = primeFactors(b);
  const both: number[] = []; const restB = [...fb];
  const onlyA = fa.filter((x) => { const i = restB.indexOf(x); if (i >= 0) { both.push(x); restB.splice(i, 1); return false; } return true; });
  const hcf = both.reduce((s, x) => s * x, 1);
  const list = (l: number[]) => l.join(" × ") || "1";
  return (
    <div>
      <p className="text-sm">{a} = {fa.join(" × ")}　　{b} = {fb.join(" × ")}</p>
      <svg viewBox="0 0 360 200" width={360} className="max-w-full" role="img" aria-label={`Venn diagram of the prime factors of ${a} and ${b}`}>
        <circle cx={130} cy={105} r={80} fill="#bae6fd" fillOpacity={0.6} stroke="currentColor" />
        <circle cx={230} cy={105} r={80} fill="#fde68a" fillOpacity={0.6} stroke="currentColor" />
        <text x={90} y={20} fontSize={14} fontWeight={600} fill="currentColor">{a}</text>
        <text x={255} y={20} fontSize={14} fontWeight={600} fill="currentColor">{b}</text>
        <text x={95} y={110} textAnchor="middle" fontSize={15} fill="currentColor">{r ? list(onlyA) : "?"}</text>
        <text x={180} y={110} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">{r ? list(both) : "?"}</text>
        <text x={265} y={110} textAnchor="middle" fontSize={15} fill="currentColor">{r ? list(restB) : "?"}</text>
      </svg>
      <p className="text-lg">Middle multiplied = HCF: <Blank show={r}>{hcf}</Blank></p>
      <p className="text-lg">What's left on each side: <Blank show={r}><Frac n={a / hcf} d={b / hcf} /></Blank></p>
    </div>
  );
}

function Forces({ p, r }: { p: P; r: boolean }) {
  const left = arr<number | string>(p.left), right = arr<number | string>(p.right), up = arr<string>(p.up), down = arr<string>(p.down), unit = str(p.unit);
  const L = left.reduce<number>((s, x) => s + (Number(x) || 0), 0), R = right.reduce<number>((s, x) => s + (Number(x) || 0), 0);
  const len = (x: number | string) => 30 + Math.min(Number(x) || 30, 60) * 1.1;
  return (
    <div>
      <svg viewBox="0 0 440 240" width={440} className="h-auto max-w-full" role="img" aria-label="Force arrows on an object">
        <defs><marker id="ah" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="8" orient="auto"><path d="M0,0 L16,8 L0,16 z" fill="currentColor" /></marker></defs>
        <rect x={180} y={90} width={80} height={60} fill="#e5e7eb" stroke="currentColor" strokeWidth={2} />
        {left.map((x, i) => { const y = 110 + i * 22; const x2 = 175 - len(x); return <g key={`l${i}`}><line x1={175} y1={y} x2={x2} y2={y} stroke="currentColor" strokeWidth={4} markerEnd="url(#ah)" /><text x={(175 + x2) / 2} y={y - 14} textAnchor="middle" fontSize={18} fontWeight={600} fill="currentColor">{x} {unit}</text></g>; })}
        {right.map((x, i) => { const y = 110 + i * 22; const x2 = 265 + len(x); return <g key={`r${i}`}><line x1={265} y1={y} x2={x2} y2={y} stroke="currentColor" strokeWidth={4} markerEnd="url(#ah)" /><text x={(265 + x2) / 2} y={y - 14} textAnchor="middle" fontSize={18} fontWeight={600} fill="currentColor">{x} {unit}</text></g>; })}
        {up.map((t, i) => <g key={`u${i}`}><line x1={220} y1={85} x2={220} y2={30} stroke="currentColor" strokeWidth={4} markerEnd="url(#ah)" /><text x={238} y={62} fontSize={18} fill="currentColor">{t}</text></g>)}
        {down.map((t, i) => <g key={`d${i}`}><line x1={220} y1={155} x2={220} y2={212} stroke="currentColor" strokeWidth={4} markerEnd="url(#ah)" /><text x={238} y={190} fontSize={18} fill="currentColor">{t}</text></g>)}
      </svg>
      {(left.length > 0 || right.length > 0) && <p className="text-lg">Resultant: <Blank show={r}>{fmt(Math.abs(R - L))} {unit} {R > L ? "to the right" : L > R ? "to the left" : "(balanced)"}</Blank></p>}
      {str(p.caption) && <p className="text-sm">{str(p.caption)}</p>}
    </div>
  );
}

// ---- Factor tree: he fills it in; each branch checks itself and explains mistakes ---------------------------------
type Node = { n: number; kids?: [Node, Node]; prime?: boolean; msg?: string };
const leaves = (t: Node): Node[] => (t.kids ? [...leaves(t.kids[0]), ...leaves(t.kids[1])] : [t]);

function FactorTree({ n, onTool, tool, readOnly }: { n: number; onTool?: (t: Record<string, unknown>) => void; tool?: Record<string, unknown> | null; readOnly: boolean }) {
  const fromTool = tool && tool.kind === "factortree" && tool.n === n ? (tool.tree as Node) : null;
  const [tree, setTree] = useState<Node>(fromTool ?? { n });
  useEffect(() => { if (readOnly && fromTool) setTree(fromTool); }, [readOnly, JSON.stringify(fromTool)]);
  const done = useMemo(() => leaves(tree).every((l) => l.prime), [tree]);
  function update(next: Node) { setTree(next); onTool?.({ kind: "factortree", n, tree: next, done: leaves(next).every((l) => l.prime) }); }
  const clone = (t: Node): Node => JSON.parse(JSON.stringify(t));
  function act(path: number[], fn: (node: Node) => void) { const t = clone(tree); let x = t; for (const i of path) x = x.kids![i]; fn(x); update(t); }
  const primes = leaves(tree).map((l) => l.n).sort((a, b) => a - b);

  function View({ node, path }: { node: Node; path: number[] }) {
    const [a, setA] = useState(""); const [b, setB] = useState("");
    return (
      <div className="flex flex-col items-center">
        <span className={`flex h-11 min-w-[44px] items-center justify-center rounded-full border-2 px-2 text-lg font-semibold ${node.prime ? "border-emerald-600 bg-emerald-100" : "border-foreground/50 bg-card"}`}>{node.n}</span>
        {node.kids ? (
          <div className="mt-1 flex gap-6 border-t-2 border-foreground/40 pt-2">
            <View node={node.kids[0]} path={[...path, 0]} /><View node={node.kids[1]} path={[...path, 1]} />
          </div>
        ) : !node.prime && !readOnly ? (
          <div className="mt-2 flex flex-col items-center gap-1 text-sm">
            <span className="flex items-center gap-1">
              <input aria-label={`First factor of ${node.n}`} value={a} onChange={(e) => setA(e.target.value)} inputMode="numeric" className="h-11 w-16 rounded border border-input bg-card text-center text-lg" />
              ×
              <input aria-label={`Second factor of ${node.n}`} value={b} onChange={(e) => setB(e.target.value)} inputMode="numeric" className="h-11 w-16 rounded border border-input bg-card text-center text-lg" />
            </span>
            <span className="flex gap-1">
              <button type="button" className="min-h-[44px] rounded-md border border-border bg-card px-3" onClick={() => act(path, (x) => {
                const p = Number(a), q = Number(b);
                if (!p || !q) { x.msg = "Type two numbers."; return; }
                if (p === 1 || q === 1) { x.msg = `1 isn't a prime number, so it doesn't go in a factor tree. Find two numbers bigger than 1 that make ${x.n}.`; return; }
                if (p * q !== x.n) { x.msg = `${p} × ${q} = ${p * q}, not ${x.n}. Try again.`; return; }
                x.kids = [{ n: p }, { n: q }]; x.msg = undefined;
              })}>Split</button>
              <button type="button" className="min-h-[44px] rounded-md border border-emerald-600 bg-card px-3" onClick={() => act(path, (x) => {
                if (isPrime(x.n)) { x.prime = true; x.msg = undefined; }
                else { const f = primeFactors(x.n)[0]; x.msg = `${x.n} isn't prime: ${f} goes into it. Split it.`; }
              })}>It's prime</button>
            </span>
            {node.msg && <span role="alert" className="max-w-[14rem] text-center text-red-700">{node.msg}</span>}
          </div>
        ) : node.msg ? <span className="mt-1 max-w-[14rem] text-center text-xs text-red-700">{node.msg}</span> : null}
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 text-sm">Split {n} into two numbers that multiply to make it. Keep splitting until every number is prime, then circle it with "It's prime".</p>
      <div className="overflow-x-auto"><View node={tree} path={[]} /></div>
      {done && <p className="mt-3 text-lg font-medium">🎉 {n} = {primes.join(" × ")}</p>}
      {!readOnly && tree.kids && <button type="button" className="mt-2 min-h-[40px] text-sm underline" onClick={() => update({ n })}>Start again</button>}
    </div>
  );
}


/** Factor pairs joined by arches: every pair has one number at or below the square root, which is where the arches meet. */
function Rainbow({ n }: { n: number }) {
  const f: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) f.push(d);
  const root = Math.sqrt(n), W = 560, x = (i: number) => 30 + (i * (W - 60)) / Math.max(f.length - 1, 1);
  const pairs = f.filter((d) => d <= root).map((d) => [f.indexOf(d), f.indexOf(n / d)]);
  const cols = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899"];
  const midX = f.length % 2 ? x((f.length - 1) / 2) : (x(f.length / 2 - 1) + x(f.length / 2)) / 2;
  return (
    <figure className="max-w-xl">
      <svg viewBox={`0 0 ${W} 200`} className="w-full" role="img" aria-label={`Factor pairs of ${n}: ${pairs.map(([a, b]) => `${f[a]} × ${f[b]}`).join(", ")}`}>
        {pairs.map(([a, b], k) => { const x1 = x(a), x2 = x(b), r = (x2 - x1) / 2; return r > 0
          ? <path key={k} d={`M ${x1} 160 A ${r} ${Math.min(r, 140)} 0 0 1 ${x2} 160`} fill="none" stroke={cols[k % cols.length]} strokeWidth="4" />
          : <circle key={k} cx={x1} cy="138" r="10" fill="none" stroke={cols[k % cols.length]} strokeWidth="4" />; })}
        <line x1={midX} y1="20" x2={midX} y2="182" stroke="#0f172a" strokeDasharray="4 4" />
        <text x={midX} y="16" textAnchor="middle" fontSize="13" fontWeight="bold">√{n} {Number.isInteger(root) ? "=" : "≈"} {Math.round(root * 10) / 10}</text>
        {f.map((d, i) => <text key={d} x={x(i)} y="182" textAnchor="middle" fontSize="16" fontWeight={d <= root ? "bold" : "normal"} fill={d <= root ? "#0f172a" : "#64748b"}>{d}</text>)}
      </svg>
      <figcaption className="text-sm text-muted-foreground">Every factor pair of {n} has one number on the left of the line. So to check if a number is prime, you only need to test up to its square root.</figcaption>
    </figure>
  );
}


/** Prime "LEGO bricks" for HCF and LCM. Step 1: each number as its bricks. Step 2: bricks they share slide into the
 *  middle. Step 3: the middle builds the HCF. Step 4: shared once plus the leftovers builds the LCM. */
function Bricks({ a, b }: { a: number; b: number }) {
  const primesOf = (n: number) => { const out: number[] = []; let m = n; for (let d = 2; d * d <= m; d++) while (m % d === 0) { out.push(d); m /= d; } if (m > 1) out.push(m); return out; };
  const pa = primesOf(a), pb = primesOf(b);
  const shared: number[] = []; const restB = [...pb]; const restA: number[] = [];
  for (const p of pa) { const i = restB.indexOf(p); if (i >= 0) { shared.push(p); restB.splice(i, 1); } else restA.push(p); }
  const hcf = shared.reduce((x, y) => x * y, 1), lcm = [...shared, ...restA, ...restB].reduce((x, y) => x * y, 1);
  const [step, setStep] = useState(0);
  const col: Record<number, string> = { 2: "#ef4444", 3: "#3b82f6", 5: "#eab308", 7: "#22c55e", 11: "#a855f7", 13: "#f97316" };
  const Brick = ({ p, faded = false }: { p: number; faded?: boolean }) => (
    <span className="relative inline-flex h-11 w-12 items-center justify-center rounded-md text-lg font-bold text-white shadow transition-all duration-500"
      style={{ background: col[p] ?? "#64748b", opacity: faded ? 0.25 : 1 }}>
      <span className="absolute -top-1.5 left-2 h-2 w-3 rounded-sm" style={{ background: col[p] ?? "#64748b" }} />
      <span className="absolute -top-1.5 right-2 h-2 w-3 rounded-sm" style={{ background: col[p] ?? "#64748b" }} />{p}
    </span>
  );
  const row = (label: string, list: number[], tone: string) => (
    <div className={`flex min-h-[64px] flex-wrap items-center gap-2 rounded-lg border-2 border-dashed p-2 ${tone}`}>
      <span className="w-24 text-sm font-semibold">{label}</span>{list.map((p, i) => <Brick key={i} p={p} />)}{!list.length && <span className="text-sm text-muted-foreground">nothing left</span>}
    </div>
  );
  const STEPS = [
    `Every number is built from prime bricks. ${a} = ${pa.join(" × ")} and ${b} = ${pb.join(" × ")}.`,
    `Find the bricks they both have and slide them into the middle: ${shared.join(", ")}.`,
    `HCF: the biggest number that fits inside both. Build it from only the shared bricks: ${shared.join(" × ")} = ${hcf}.`,
    `LCM: the smallest number with both inside it. Use the shared bricks once, plus the leftovers: ${[...shared, ...restA, ...restB].join(" × ")} = ${lcm}. Check: ${lcm} ÷ ${a} = ${lcm / a} and ${lcm} ÷ ${b} = ${lcm / b}.`,
  ];
  return (
    <div className="space-y-2">
      {step === 0 ? (
        <>{row(`${a}`, pa, "border-sky-300")}{row(`${b}`, pb, "border-amber-300")}</>
      ) : (
        <>
          {row(`Only ${a}`, restA, "border-sky-300")}
          <div className={`flex min-h-[64px] flex-wrap items-center gap-2 rounded-lg border-2 p-2 ${step >= 2 ? "border-emerald-500 bg-emerald-50" : "border-slate-400"}`}>
            <span className="w-24 text-sm font-semibold">Both</span>{shared.map((p, i) => <Brick key={i} p={p} />)}
            {step >= 2 && <span className="ml-2 text-lg font-bold text-emerald-800">= {hcf} (HCF)</span>}
          </div>
          {row(`Only ${b}`, restB, "border-amber-300")}
          {step >= 3 && <p className="rounded-md bg-violet-50 px-3 py-2 text-lg font-bold text-violet-900">Everything on screen: {[...shared, ...restA, ...restB].join(" × ")} = {lcm} (LCM)</p>}
        </>
      )}
      <p className="text-sm">{STEPS[step]}</p>
      <div className="flex gap-2">
        {step > 0 && <button type="button" className="min-h-[40px] rounded-md border border-border bg-card px-3 text-sm" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 && <button type="button" className="min-h-[40px] rounded-md bg-primary px-3 text-sm text-primary-foreground" onClick={() => setStep(step + 1)}>{["Pair them up", "Build the HCF", "Build the LCM"][step]}</button>}
      </div>
    </div>
  );
}
