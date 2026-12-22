// Label-the-diagram answer for filtration: tap a numbered box on the drawing, then tap the word that belongs there.
// It saves the same text as a gap-fill ("funnel, filter paper, …"), so marking and William's mirror work unchanged.
import { useState } from "react";

/** Where each label box sits, and the point on the apparatus its line touches. */
const SPOTS: Record<string, { box: [number, number]; at: [number, number]; name: string }> = {
  funnel: { box: [8, 62], at: [178, 92], name: "the cone-shaped holder" },
  paper: { box: [352, 50], at: [302, 84], name: "the lining inside the cone" },
  residue: { box: [352, 122], at: [252, 138], name: "the grains left behind" },
  flask: { box: [8, 262], at: [193, 278], name: "the container underneath" },
  filtrate: { box: [352, 292], at: [268, 318], name: "the liquid that came through" },
};
const BW = 140, BH = 44;

export function FiltrationLabels({ spots, bank, words, onChange, disabled }: { spots: string[]; bank: string[]; words: string[]; onChange: (w: string[]) => void; disabled: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const firstEmpty = spots.findIndex((_, i) => !words[i]);
  const active = disabled ? -1 : picked ?? firstEmpty;
  function place(word: string) {
    if (active < 0) return;
    // A word can only be in one box, so placing it again moves it.
    const next = spots.map((_, i) => (i === active ? word : words[i] === word ? "" : words[i] ?? ""));
    onChange(next);
    setPicked(null);
  }
  return (
    <div className="space-y-3">
      <svg viewBox="0 0 500 370" className="block h-auto w-full max-w-[560px] text-foreground" role="group" aria-label="Sandy water being filtered through a cone into a flask, with numbered boxes to label.">
        {/* flask and the clear liquid in it */}
        <path d="M212 330 L196 330 Q176 330 184 312 L190 298 L290 298 L296 312 Q304 330 284 330 Z" fill="#bae6fd" />
        <path d="M222 196 L222 232 L182 314 Q174 332 196 332 L284 332 Q306 332 298 314 L258 232 L258 196" fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
        <path d="M216 196 H264" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        {/* filter paper, the muddy water and the grains */}
        <path d="M172 72 L240 158 L308 72 Z" fill="#fef9c3" stroke="#a16207" strokeWidth={2} strokeDasharray="5 3" />
        <path d="M190 95 L240 158 L290 95 Z" fill="#d6c7a1" />
        <path d="M219 131 L240 157 L261 131 Q240 122 219 131 Z" fill="#b45309" />
        {[[228, 134], [236, 131], [245, 132], [252, 135], [233, 141], [241, 139], [248, 142], [238, 148], [243, 150]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={2} fill="#78350f" />)}
        {/* the cone and its stem */}
        <path d="M158 64 L232 168 L232 222 L248 214 L248 168 L322 64" fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
        {/* drips */}
        {[238, 258, 280].map((y) => <path key={y} d={`M240 ${y} q5 8 0 11 q-5 -3 0 -11`} fill="#38bdf8" />)}
        {/* the mixture going in */}
        <path d="M240 14 V50 M232 41 L240 52 L248 41" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <text x={254} y={26} fontSize={15} fill="currentColor">mixture poured in</text>
        {spots.map((s, i) => {
          const p = SPOTS[s];
          if (!p) return null;
          const [x, y] = p.box, on = i === active, left = x < 200;
          return (
            <g key={s} role="button" tabIndex={disabled ? -1 : 0} aria-pressed={on} aria-label={`Box ${i + 1}, ${p.name}: ${words[i] || "empty"}`}
              onClick={() => { if (!disabled) setPicked(i); }}
              onKeyDown={(e) => { if (!disabled && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setPicked(i); } }}
              style={{ cursor: disabled ? "default" : "pointer" }}>
              <line x1={left ? x + BW : x} y1={y + BH / 2} x2={p.at[0]} y2={p.at[1]} stroke="#475569" strokeWidth={1.5} />
              <circle cx={p.at[0]} cy={p.at[1]} r={4} fill="#475569" />
              <rect x={x} y={y} width={BW} height={BH} rx={8} fill={words[i] ? "#dcfce7" : "#ffffff"} stroke={on ? "#2563eb" : words[i] ? "#15803d" : "#94a3b8"} strokeWidth={on ? 3 : 1.5} strokeDasharray={words[i] || on ? undefined : "5 4"} />
              <text x={x + 10} y={y + 28} fontSize={16} fontWeight={700} fill="#334155">{i + 1}</text>
              <text x={x + 26} y={y + 28} fontSize={words[i] ? 16 : 15} fontWeight={words[i] ? 600 : 400} fill={words[i] ? "#14532d" : "#64748b"}>{words[i] || (on ? "pick a word" : "?")}</text>
            </g>
          );
        })}
      </svg>
      {!disabled && (
        <div>
          <p className="text-sm font-medium">{active >= 0 ? `Tap the word for box ${active + 1}.` : "All filled in. Tap a box to change it."}</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Words">
            {bank.map((b) => (
              <button key={b} type="button" disabled={active < 0} onClick={() => place(b)}
                className={`min-h-[44px] rounded-full border px-4 text-base ${words.includes(b) ? "border-border bg-card opacity-50" : "border-border bg-card hover:border-ring"}`}>{b}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
