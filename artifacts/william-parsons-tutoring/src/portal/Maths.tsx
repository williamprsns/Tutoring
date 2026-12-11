// Proper maths notation for text that was typed with a keyboard: "3/5" becomes a stacked fraction,
// "13^2" a real power, "sqrt(49)" a root sign, "pi" π, and a hyphen before a number a true minus sign.
// Clear divisions already written with ÷ stay as they are. Used for questions, options, hints, answers and notes.
import { Fragment, useEffect, useState, type ReactNode } from "react";

const FRAC = /(?<![\d.\/])(\d+)\/(\d+)(?![\d\/])/g;

export function Frac({ n, d }: { n: ReactNode; d: ReactNode }) {
  return (
    <span className="mx-[0.1em] inline-flex flex-col items-center align-middle text-[0.85em] leading-none" role="math" aria-label={`${n} over ${d}`}>
      <span className="px-[0.15em] pb-[0.1em]">{n}</span>
      <span className="w-full border-t-[0.09em] border-current px-[0.15em] pt-[0.1em]">{d}</span>
    </span>
  );
}

/** Tidies symbols, then turns a/b into stacked fractions. Words such as "and/or" are left alone. */
export function tidy(text: string) {
  return text
    .replace(/\bsqrt\(([^)]+)\)/g, "√$1")
    .replace(/\bpi\b/g, "π")
    .replace(/(\d)\s*\*\s*(\d)/g, "$1 × $2")
    .replace(/\^2\b/g, "²").replace(/\^3\b/g, "³")
    .replace(/(^|[\s(=:,])-(?=\d)/g, "$1−")
    .replace(/(\d) - (\d)/g, "$1 − $2");
}

export function Maths({ text, className }: { text: string; className?: string }) {
  const t = tidy(text ?? "");
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of t.matchAll(FRAC)) {
    const i = m.index ?? 0;
    if (i > last) out.push(t.slice(last, i));
    out.push(<Frac key={i} n={m[1]} d={m[2]} />);
    last = i + m[0].length;
  }
  if (last < t.length) out.push(t.slice(last));
  return <span className={className}>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</span>;
}

/**
 * Answer box that can switch to a stacked fraction (two boxes, top and bottom). The value is always plain text,
 * "3/4" for a fraction, so marking works the same either way.
 */
export function AnswerInput({ value, onChange, numeric, disabled, inputClass }: {
  value: string; onChange: (v: string) => void; numeric?: boolean; disabled?: boolean; inputClass: string;
}) {
  const isFrac = /^\s*-?\d*\s*\/\s*\d*\s*$/.test(value) && value.includes("/");
  const [frac, setFrac] = useState(isFrac);
  useEffect(() => { if (isFrac) setFrac(true); }, [isFrac]);
  const [top, bottom] = value.includes("/") ? value.split("/").map((s) => s.trim()) : [value, ""];
  const mode = numeric ? "decimal" : "text";
  return (
    <div className="mt-1 flex items-center gap-3">
      {frac ? (
        <span className="inline-flex flex-col items-center gap-1" role="group" aria-label="Fraction answer">
          <input aria-label="Top of the fraction" value={top} disabled={disabled} inputMode="numeric" autoComplete="off"
            onChange={(e) => onChange(`${e.target.value}/${bottom}`)} className={`${inputClass} w-24 text-center text-lg`} />
          <span className="h-0.5 w-24 bg-foreground" aria-hidden />
          <input aria-label="Bottom of the fraction" value={bottom} disabled={disabled} inputMode="numeric" autoComplete="off"
            onChange={(e) => onChange(`${top}/${e.target.value}`)} className={`${inputClass} w-24 text-center text-lg`} />
        </span>
      ) : (
        <input aria-label="Your answer" value={value} disabled={disabled} inputMode={mode} autoComplete="off"
          onChange={(e) => onChange(e.target.value)} className={`${inputClass} text-lg`} />
      )}
      {!disabled && (
        <button type="button" className="min-h-[44px] shrink-0 rounded-md border border-border px-3 text-sm" aria-pressed={frac}
          onClick={() => { setFrac(!frac); onChange(""); }}>
          {frac ? "Normal answer" : <span className="inline-flex items-center gap-1">Fraction <Frac n="a" d="b" /></span>}
        </button>
      )}
    </div>
  );
}
