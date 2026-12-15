// Answer widgets for questions where multiple choice gives too much away: tap numbers on a grid, or build a factor tree.
// Each turns what he does into one tidy text answer ("2, 3, 5, 7" or "2 × 2 × 3 × 5"), so marking stays a simple
// comparison with the key on the server.
import { useEffect, useState } from "react";
import type { Widget } from "./types";

const isPrime = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
export const pickAnswer = (nums: number[]) => [...nums].sort((a, b) => a - b).join(", ");
export const treeAnswer = (primes: number[]) => [...primes].sort((a, b) => a - b).join(" × ");

/** Two or more labelled number boxes, for questions with more than one answer. Joined in order: "58, 52". */
function Boxes({ ask, value, onChange, disabled }: { ask: string[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const vals = ask.map((_, i) => (value.split(",")[i] ?? "").trim());
  return (
    <div className="mt-1 space-y-3">
      {ask.map((label, i) => (
        <label key={label} className="block text-sm font-medium">{label}
          <input inputMode="numeric" value={vals[i]} disabled={disabled}
            onChange={(e) => { const next = [...vals]; next[i] = e.target.value.replace(/[^\d.]/g, ""); onChange(next.join(", ")); }}
            className="mt-1 block min-h-[48px] w-32 rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring" placeholder="?" />
        </label>
      ))}
    </div>
  );
}

export function WidgetInput({ widget, value, onChange, disabled = false }: { widget: Widget; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  if (widget.kind === "pick") return <NumberPick from={widget.from} to={widget.to} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "primetest") return <PrimeTest key={widget.n} n={widget.n} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "tree") return <FactorTree key={widget.root} root={widget.root} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "boxes") return <Boxes ask={widget.ask} value={value} onChange={onChange} disabled={disabled} />;
  // Trees side by side as working; the answer is the number he types underneath.
  return (
    <div>
      {!disabled && (
        <div className="grid gap-3 sm:grid-cols-2">
          <p className="text-sm text-muted-foreground sm:col-span-2">Build both trees: split each number until every branch is a green prime. Then use them to work out the answer.</p>
          {widget.roots.map((r) => <FactorTree key={r} root={r} value="" onChange={() => {}} disabled={false} compact />)}
        </div>
      )}
      {widget.ask?.length ? (
        // Several answers (HCF and LCM): one box each, joined into "HCF 12, LCM 180".
        <div className="mt-3 flex flex-wrap gap-3">
          {widget.ask.map((label, i) => {
            const parts = Object.fromEntries(value.split(",").map((x) => x.trim().split(/\s+/)).filter((x) => x.length === 2).map(([k, v]) => [k.toUpperCase(), v]));
            return (
              <label key={label} className="block text-sm font-medium">{label}
                <input inputMode="numeric" value={parts[label.toUpperCase()] ?? ""} disabled={disabled}
                  onChange={(e) => { const next = { ...parts, [label.toUpperCase()]: e.target.value.replace(/[^\d.]/g, "") };
                    onChange(widget.ask!.map((l) => `${l} ${next[l.toUpperCase()] ?? ""}`.trim()).join(", ")); }}
                  className="mt-1 block min-h-[48px] w-32 rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring" placeholder="?" aria-describedby={i === 0 ? undefined : undefined} />
              </label>
            );
          })}
        </div>
      ) : (
        <label className="mt-3 block text-sm font-medium">Your answer
          <input inputMode="numeric" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
            className="mt-1 block min-h-[48px] w-40 rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring" placeholder="?" />
        </label>
      )}
    </div>
  );
}

/** Tap every number that belongs in the answer. */
function NumberPick({ from, to, value, onChange, disabled }: { from: number; to: number; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const picked = new Set(value.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n >= from && n <= to));
  const nums = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const toggle = (n: number) => { const s = new Set(picked); if (s.has(n)) s.delete(n); else s.add(n); onChange(pickAnswer([...s])); };
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">Tap every number that belongs. Tap again to take it out.</p>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10" role="group" aria-label="Numbers">
        {nums.map((n) => (
          <button key={n} type="button" disabled={disabled} aria-pressed={picked.has(n)} onClick={() => toggle(n)}
            className={`min-h-[44px] rounded-md border text-base tabular-nums ${picked.has(n) ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-border bg-card hover:border-ring"}`}>{n}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">{picked.size ? <>You've picked: <span className="font-medium">{pickAnswer([...picked])}</span></> : "Nothing picked yet."}</p>
    </div>
  );
}

type Node = { n: number; kids?: [Node, Node] };
const leaves = (t: Node): number[] => (t.kids ? [...leaves(t.kids[0]), ...leaves(t.kids[1])] : [t.n]);

/** Split the number into two factors, then keep splitting until every branch ends in a prime (which turns green). */
function FactorTree({ root, value, onChange, disabled, compact = false }: { root: number; value: string; onChange: (v: string) => void; disabled: boolean; compact?: boolean }) {
  const [tree, setTree] = useState<Node>({ n: root });
  const [history, setHistory] = useState<Node[]>([]);
  const done = leaves(tree).every(isPrime);
  useEffect(() => { onChange(done ? treeAnswer(leaves(tree)) : ""); }, [tree]);
  if (disabled) return <p className="text-sm">His factor tree: <span className="font-medium">{value || "still building…"}</span></p>;

  function split(path: number[], a: number, b: number) {
    const copy = structuredClone(tree) as Node;
    let node = copy; for (const i of path) node = node.kids![i];
    node.kids = [{ n: a }, { n: b }];
    setHistory([...history, tree]); setTree(copy);
  }
  return (
    <div>
      {!compact && <p className="mb-2 text-sm text-muted-foreground">Split each number into two that multiply to make it. Primes turn green: keep going until every branch is green.</p>}
      <div className="overflow-x-auto rounded-md border border-border bg-background p-3"><Branch node={tree} path={[]} split={split} /></div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        {history.length > 0 && <button type="button" className="min-h-[40px] rounded-md border border-border bg-card px-3" onClick={() => { setTree(history[history.length - 1]); setHistory(history.slice(0, -1)); }}>Undo</button>}
        {done ? <span className="font-medium text-emerald-800">{root} = {treeAnswer(leaves(tree))}</span> : !compact && <span className="text-muted-foreground">Keep splitting the numbers that aren't green.</span>}
      </div>
    </div>
  );
}

function Branch({ node, path, split }: { node: Node; path: number[]; split: (path: number[], a: number, b: number) => void }) {
  const prime = isPrime(node.n);
  const [a, setA] = useState("");
  const [err, setErr] = useState("");
  function go() {
    const x = Number(a);
    if (!Number.isInteger(x) || x < 2 || x >= node.n || node.n % x !== 0) { setErr(`${a || "?"} doesn't go into ${node.n} exactly. Try another.`); return; }
    setErr(""); split(path, x, node.n / x);
  }
  return (
    <div className="flex flex-col items-center">
      <span className={`inline-flex min-h-[40px] min-w-[48px] items-center justify-center rounded-full border-2 px-3 text-base font-semibold tabular-nums ${prime ? "border-emerald-600 bg-emerald-100 text-emerald-900" : "border-slate-400 bg-card"}`}>{node.n}</span>
      {node.kids ? (
        <>
          <span className="flex w-24 justify-between" aria-hidden><span className="h-4 w-px origin-top rotate-[35deg] bg-slate-400" /><span className="h-4 w-px origin-top -rotate-[35deg] bg-slate-400" /></span>
          <div className="flex gap-4"><Branch node={node.kids[0]} path={[...path, 0]} split={split} /><Branch node={node.kids[1]} path={[...path, 1]} split={split} /></div>
        </>
      ) : !prime && (
        <div className="mt-1 flex flex-col items-center">
          <span className="flex items-center gap-1 text-sm">
            <input aria-label={`A factor of ${node.n}`} inputMode="numeric" value={a} onChange={(e) => { setA(e.target.value.replace(/\D/g, "")); setErr(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }}
              className="h-10 w-14 rounded-md border border-input bg-card text-center text-base" placeholder="?" />
            <span>× {a && Number(a) > 1 && node.n % Number(a) === 0 ? node.n / Number(a) : "?"}</span>
            <button type="button" className="min-h-[40px] rounded-md bg-primary px-3 text-primary-foreground" onClick={go}>Split</button>
          </span>
          {err && <span className="mt-1 max-w-[12rem] text-center text-xs text-red-700">{err}</span>}
        </div>
      )}
    </div>
  );
}

/** Is it prime? First find the square numbers it sits between (so you know where to stop), then tap each prime to test:
 *  it shows the division, and greys out the ones that don't go in. The answer is the primes he chose to test. */
function PrimeTest({ n, value, onChange, disabled }: { n: number; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const squares = Array.from({ length: 13 }, (_, i) => (i + 1) * (i + 1));
  const below = squares.filter((q) => q <= n).at(-1) ?? 1;
  const [sq, setSq] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const tested = value.split(/[,\s]+/).map(Number).filter((x) => x > 1);
  const primes = [2, 3, 5, 7, 11, 13];
  if (disabled) return <p className="text-sm">He's testing: <span className="font-medium">{value || "…"}</span></p>;
  function tapSquare(q: number) {
    if (q > n) { setMsg(`${q} is bigger than ${n}. Pick a smaller square.`); return; }
    if (q !== below) { setMsg(`${q} fits, but is there a bigger square that's still under ${n}?`); return; }
    setMsg(""); setSq(q);
  }
  const toggle = (p: number) => onChange(pickAnswer(tested.includes(p) ? tested.filter((x) => x !== p) : [...tested, p]));
  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium">1. Tap the biggest square number that's not more than {n}.</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {squares.map((q, i) => (
            <button key={q} type="button" onClick={() => tapSquare(q)} aria-pressed={sq === q}
              className={`min-h-[44px] min-w-[52px] rounded-md border px-2 text-sm tabular-nums ${sq === q ? "border-emerald-600 bg-emerald-100 font-semibold" : "border-border bg-card"}`}>
              {q}<span className="block text-[10px] text-muted-foreground">{i + 1}²</span>
            </button>
          ))}
        </div>
        {msg && <p className="mt-1 text-sm text-amber-800">{msg}</p>}
        {sq && <p className="mt-1 text-sm text-emerald-800">√{sq} = {Math.sqrt(sq)}, so √{n} is between {Math.sqrt(sq)} and {Math.sqrt(sq) + 1}. You only need to test primes up to {Math.sqrt(sq)}.</p>}
      </div>
      {sq && (
        <div>
          <p className="text-sm font-medium">2. Tap each prime you need to test.</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {primes.map((p) => {
              const on = tested.includes(p), goes = n % p === 0;
              return (
                <button key={p} type="button" onClick={() => toggle(p)} aria-pressed={on}
                  className={`min-h-[52px] min-w-[96px] rounded-md border px-2 text-left text-sm ${on ? (goes ? "border-red-500 bg-red-50" : "border-slate-300 bg-slate-100 text-slate-500") : "border-border bg-card"}`}>
                  <span className="text-base font-semibold">{p}</span>
                  {on && <span className="block text-xs">{n} ÷ {p} = {Math.floor(n / p)}{n % p ? ` r ${n % p} ✗` : " ✓ goes in!"}</span>}
                </button>
              );
            })}
          </div>
          {tested.length > 0 && <p className="mt-1 text-sm">{tested.some((p) => n % p === 0) ? `${tested.find((p) => n % p === 0)} goes into ${n}, so ${n} is not prime.` : `None of ${pickAnswer(tested)} go into ${n} so far.`}</p>}
        </div>
      )}
    </div>
  );
}
