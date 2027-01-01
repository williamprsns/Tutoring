// Answer widgets for questions where multiple choice gives too much away: tap numbers on a grid, or build a factor tree.
// Each turns what he does into one tidy text answer ("2, 3, 5, 7" or "2 × 2 × 3 × 5"), so marking stays a simple
// comparison with the key on the server.
import { useEffect, useState } from "react";
import type { Widget } from "./types";
import { FiltrationLabels } from "./Filtration";

const isPrime = (n: number) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
export const pickAnswer = (nums: number[]) => [...nums].sort((a, b) => a - b).join(", ");
export const treeAnswer = (primes: number[]) => [...primes].sort((a, b) => a - b).join(" × ");

const chip = (on: boolean) => `min-h-[44px] rounded-full border px-3 text-base ${on ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-border bg-card hover:border-ring"}`;

/** Answer format for fill: "208; dissolved, spread out" (prediction first when there is one). */
export const fillAnswer = (predict: string | null, words: string[]) => (predict !== null ? `${predict}; ` : "") + words.join(", ");
export const orderAnswer = (items: string[]) => items.join(" → ");
/** Answer format for sort: "Group: a, b; Other: c" with items in alphabetical order inside each group. */
export const sortAnswer = (groups: string[], placed: Record<string, string>) =>
  groups.map((g) => `${g}: ${Object.keys(placed).filter((k) => placed[k] === g).sort((a, b) => a.localeCompare(b)).join(", ")}`).join("; ");

/** Predict, then explain: an optional number box, then a sentence whose gaps he fills by tapping words. */
function FillIn({ w, value, onChange, disabled }: { w: Extract<Widget, { kind: "fill" }>; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const [pPart, wPart] = w.predict ? (value.includes(";") ? [value.split(";")[0].trim(), value.split(";").slice(1).join(";")] : [value.trim(), ""]) : [null, value];
  const words = w.choices.map((_, i) => (wPart.split(",")[i] ?? "").trim());
  const emit = (p: string | null, ws: string[]) => onChange(fillAnswer(p, ws));
  if (w.diagram?.kind === "filtration") return <FiltrationLabels spots={w.diagram.spots} bank={w.choices[0] ?? []} words={words} disabled={disabled} onChange={(ws) => emit(pPart, ws)} />;
  const parts = w.text.split(/(\{\d+\})/);
  return (
    <div className="space-y-3">
      {w.predict && (
        <label className="block text-sm font-medium">1. Predict: {w.predict.label}
          <span className="mt-1 flex items-center gap-2">
            <input inputMode="decimal" value={pPart ?? ""} disabled={disabled} onChange={(e) => emit(e.target.value.replace(/[^\d.]/g, ""), words)}
              className="block min-h-[48px] w-32 rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring" placeholder="?" />
            {w.predict.unit && <span className="text-base">{w.predict.unit}</span>}
          </span>
        </label>
      )}
      <div>
        {w.predict && <p className="mb-1 text-sm font-medium">2. Explain: tap a word for each gap.</p>}
        <p className="text-lg leading-loose">
          {parts.map((part, i) => {
            const m = part.match(/^\{(\d+)\}$/);
            if (!m) return <span key={i}>{part}</span>;
            const k = Number(m[1]);
            return <span key={i} className={`mx-1 inline-block min-w-[5rem] border-b-2 px-1 text-center font-semibold ${words[k] ? "border-primary text-primary" : "border-dashed border-muted-foreground text-muted-foreground"}`}>{words[k] || `gap ${k + 1}`}</span>;
          })}
        </p>
      </div>
      {!disabled && w.choices.map((opts, k) => (
        <div key={k} className="flex flex-wrap items-center gap-2" role="group" aria-label={`Words for gap ${k + 1}`}>
          <span className="w-14 text-sm text-muted-foreground">Gap {k + 1}</span>
          {opts.map((o) => (
            <button key={o} type="button" aria-pressed={words[k] === o} className={chip(words[k] === o)}
              onClick={() => { const next = [...words]; next[k] = words[k] === o ? "" : o; emit(pPart, next); }}>{o}</button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Put the steps in order: tap them in the order they happen; tap a placed step to take it back. */
function OrderSteps({ items, value, onChange, disabled }: { items: string[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const chosen = value.split("→").map((x) => x.trim()).filter((x) => items.includes(x));
  const left = items.filter((x) => !chosen.includes(x));
  const set = (xs: string[]) => onChange(orderAnswer(xs));
  return (
    <div className="space-y-3">
      <ol className="space-y-1.5" aria-label="Your order">
        {items.map((_, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-6 text-right font-semibold tabular-nums">{i + 1}.</span>
            {chosen[i]
              ? <button type="button" disabled={disabled} onClick={() => set(chosen.filter((_, j) => j !== i))} className="min-h-[44px] flex-1 rounded-md border border-primary bg-primary/10 px-3 text-left text-base">{chosen[i]}</button>
              : <span className="min-h-[44px] flex-1 rounded-md border border-dashed border-muted-foreground/50" />}
          </li>
        ))}
      </ol>
      {disabled && left.length > 0 && <p className="text-sm text-muted-foreground">Still to place: {left.join(", ")}</p>}
      {!disabled && left.length > 0 && (
        <div>
          <p className="mb-1 text-sm text-muted-foreground">Tap what happens next. Tap a step above to take it back.</p>
          <div className="flex flex-wrap gap-2">{left.map((x) => <button key={x} type="button" className={chip(false)} onClick={() => set([...chosen, x])}>{x}</button>)}</div>
        </div>
      )}
    </div>
  );
}

/** Sort into groups: tap a group under each item; tap a sorted item to send it back. */
function SortGroups({ groups, items, value, onChange, disabled }: { groups: string[]; items: string[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const placed: Record<string, string> = {};
  for (const seg of value.split(";")) {
    const i = seg.indexOf(":"); if (i < 0) continue;
    const g = seg.slice(0, i).trim(); if (!groups.includes(g)) continue;
    for (const it of seg.slice(i + 1).split(",").map((x) => x.trim())) if (items.includes(it)) placed[it] = g;
  }
  const set = (p: Record<string, string>) => onChange(sortAnswer(groups, p));
  const left = items.filter((x) => !placed[x]);
  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${groups.length === 4 ? "grid-cols-2 sm:grid-cols-4" : groups.length > 2 ? "sm:grid-cols-3" : "grid-cols-2"}`}>
        {groups.map((g) => (
          <div key={g} className="min-h-[96px] rounded-lg border bg-muted/40 p-2">
            <p className="mb-1 text-sm font-semibold">{g}</p>
            <div className="flex flex-wrap gap-1.5">
              {items.filter((x) => placed[x] === g).map((x) => (
                <button key={x} type="button" disabled={disabled} className="min-h-[40px] rounded-full border border-primary bg-card px-3 text-sm"
                  onClick={() => { const p = { ...placed }; delete p[x]; set(p); }}>{x}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {disabled && left.length > 0 && <p className="text-sm text-muted-foreground">Still to place: {left.join(", ")}</p>}
      {!disabled && left.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Where does each one go?</p>
          {left.map((x) => (
            <div key={x} className="flex flex-wrap items-center gap-2">
              <span className="min-w-[8rem] text-base font-medium">{x}</span>
              {groups.map((g) => <button key={g} type="button" className={chip(false)} onClick={() => set({ ...placed, [x]: g })}>{g}</button>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Answer format for match: the same as sort, except an item may appear under several groups. */
export const matchAnswer = (groups: string[], placed: Record<string, string[]>) =>
  groups.map((g) => `${g}: ${[...(placed[g] ?? [])].sort((a, b) => a.localeCompare(b)).join(", ")}`).join("; ");

/** Match: each group has a set number of slots, filled from a bank that never runs out. Tap a group then tap what
 *  belongs in it, or drag it in. Tap a filled slot to empty it. */
function MatchSlots({ groups, items, value, onChange, disabled }: { groups: { name: string; slots: number }[]; items: string[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const names = groups.map((g) => g.name);
  const [active, setActive] = useState(names[0]);
  const [msg, setMsg] = useState("");
  const placed: Record<string, string[]> = Object.fromEntries(names.map((n) => [n, []]));
  for (const seg of value.split(";")) {
    const i = seg.indexOf(":"); if (i < 0) continue;
    const g = seg.slice(0, i).trim();
    if (placed[g]) placed[g] = seg.slice(i + 1).split(",").map((x) => x.trim()).filter((x, j, a) => items.includes(x) && a.indexOf(x) === j);
  }
  const total = groups.reduce((n, g) => n + g.slots, 0), used = names.reduce((n, g) => n + placed[g].length, 0);
  function put(name: string, item: string) {
    if (disabled || !items.includes(item)) return;
    setActive(name);
    const g = groups.find((x) => x.name === name)!;
    if (placed[name].includes(item)) { setMsg(`${name} already has that one.`); return; }
    if (placed[name].length >= g.slots) { setMsg(`${name} is full. Tap one in it to take it out first.`); return; }
    setMsg(""); onChange(matchAnswer(names, { ...placed, [name]: [...placed[name], item] }));
  }
  function take(name: string, item: string) { setMsg(""); setActive(name); onChange(matchAnswer(names, { ...placed, [name]: placed[name].filter((x) => x !== item) })); }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {groups.map((g) => {
          const on = !disabled && active === g.name;
          return (
            <div key={g.name} role="group" aria-label={g.name} className={`rounded-lg border-2 p-2 ${on ? "border-primary bg-primary/10" : "border-border bg-card"}`}
              onDragOver={(e) => { if (!disabled) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); put(g.name, e.dataTransfer.getData("text/plain")); }}>
              <button type="button" disabled={disabled} aria-pressed={on} onClick={() => { setActive(g.name); setMsg(""); }} className="flex min-h-[44px] w-full items-center justify-between gap-1 text-left text-base font-semibold">
                {g.name}<span className="text-sm font-normal tabular-nums text-muted-foreground">{placed[g.name].length}/{g.slots}</span>
              </button>
              <div className="space-y-1.5">
                {Array.from({ length: g.slots }, (_, i) => {
                  const x = placed[g.name][i];
                  return x
                    ? <button key={i} type="button" disabled={disabled} aria-label={`Take ${x} out of ${g.name}`} onClick={() => take(g.name, x)} className="block min-h-[44px] w-full rounded-md border border-primary bg-card px-2 py-1 text-left text-sm">{x}</button>
                    : <button key={i} type="button" disabled={disabled} aria-label={`Empty slot in ${g.name}`} onClick={() => { setActive(g.name); setMsg(""); }} className="block min-h-[44px] w-full rounded-md border border-dashed border-muted-foreground/60" />;
                })}
              </div>
            </div>
          );
        })}
      </div>
      {!disabled && (
        <div>
          <p className="mb-1 text-sm text-muted-foreground">Filling in <span className="font-semibold text-foreground">{active}</span>. Tap a different triangle to switch. You can use a card more than once.</p>
          <div className="flex flex-wrap gap-2">
            {items.map((x) => <button key={x} type="button" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x)} className={chip(false)} onClick={() => put(active, x)}>{x}</button>)}
          </div>
          <p className="mt-2 min-h-[1.25rem] text-sm text-amber-800" role="status">{msg}</p>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{used === total ? "Every slot is full." : `${total - used} slot${total - used === 1 ? "" : "s"} left.`}</p>
    </div>
  );
}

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

export type TreeNode = { n: number; kids?: [TreeNode, TreeNode] };
/** onWork: his factor tree as he builds it (so William's screen can mirror it). work: a tree to show read-only, from his screen. */
export function WidgetInput({ widget, value, onChange, disabled = false, onWork, work }: { widget: Widget; value: string; onChange: (v: string) => void; disabled?: boolean; onWork?: (t: TreeNode) => void; work?: TreeNode | null }) {
  if (widget.kind === "pick") return <NumberPick from={widget.from} to={widget.to} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "primetest") return <PrimeTest key={widget.n} n={widget.n} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "tree") return <FactorTree key={widget.root} root={widget.root} value={value} onChange={onChange} disabled={disabled} onWork={onWork} work={work} />;
  if (widget.kind === "fill") return <FillIn w={widget} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "order") return <OrderSteps items={widget.items} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "sort") return <SortGroups groups={widget.groups} items={widget.items} value={value} onChange={onChange} disabled={disabled} />;
  if (widget.kind === "match") return <MatchSlots groups={widget.groups} items={widget.items} value={value} onChange={onChange} disabled={disabled} />;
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
function FactorTree({ root, value, onChange, disabled, compact = false, onWork, work }: { root: number; value: string; onChange: (v: string) => void; disabled: boolean; compact?: boolean; onWork?: (t: Node) => void; work?: Node | null }) {
  const [tree, setTree] = useState<Node>({ n: root });
  const [history, setHistory] = useState<Node[]>([]);
  const done = leaves(tree).every(isPrime);
  useEffect(() => { onChange(done ? treeAnswer(leaves(tree)) : ""); onWork?.(tree); }, [tree]);
  if (disabled && work && work.n === root) {
    // William's mirror of his screen: the same tree, split for split, without the boxes.
    const finished = leaves(work).every(isPrime);
    return (
      <div>
        <div className="overflow-x-auto rounded-md border border-border bg-background p-3"><Branch node={work} path={[]} split={() => {}} readOnly /></div>
        <p className="mt-2 text-sm">{finished ? <span className="font-medium text-emerald-800">{root} = {treeAnswer(leaves(work))}</span> : <span className="text-muted-foreground">Still splitting: {leaves(work).filter((x) => !isPrime(x)).join(", ")} to go.</span>}</p>
      </div>
    );
  }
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

function Branch({ node, path, split, readOnly = false }: { node: Node; path: number[]; split: (path: number[], a: number, b: number) => void; readOnly?: boolean }) {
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
          <div className="flex gap-4"><Branch node={node.kids[0]} path={[...path, 0]} split={split} readOnly={readOnly} /><Branch node={node.kids[1]} path={[...path, 1]} split={split} readOnly={readOnly} /></div>
        </>
      ) : !prime && readOnly ? (
        <span className="mt-1 text-xs text-muted-foreground">not split yet</span>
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
