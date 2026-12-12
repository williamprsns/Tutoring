// Fun, competitive charts of a pupil's own data. William sees every tile in Insights with a "Send to him" toggle;
// the pupil sees only the tiles William has sent, in "My data" on his dashboard. Same component, two voices.
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { btn, btnGhost, card } from "./ui";
import type { InsightRow } from "./Insights";

export type Audience = "tutor" | "pupil";
export type TileKey = "counts" | "level" | "medals" | "strands" | "speed" | "rising";

/** Every chart tile, in the order they appear in Insights and on his dashboard. */
export const TILES: { key: TileKey; tutor: string; pupil: string; emoji: string }[] = [
  { key: "counts", tutor: "Questions by area", pupil: "Questions you've answered", emoji: "🧮" },
  { key: "level", tutor: "Points and level", pupil: "Your level", emoji: "🚀" },
  { key: "medals", tutor: "Medal cabinet", pupil: "Your medal cabinet", emoji: "🏅" },
  { key: "strands", tutor: "Accuracy by area", pupil: "How accurate you are", emoji: "🎯" },
  { key: "speed", tutor: "Speed and accuracy", pupil: "Fast and right", emoji: "⚡" },
  { key: "rising", tutor: "On the rise", pupil: "Getting better", emoji: "📈" },
];

// ---------- the rules behind the tiles (stated once, shown in Insights) ----------
export const LEVEL_SIZE = 50;
const LEVEL_NAMES = ["Rookie", "Explorer", "Challenger", "Ace", "Champion", "Legend"];
export const levelOf = (points: number) => {
  const n = Math.floor(Math.max(0, points) / LEVEL_SIZE) + 1;
  return { n, name: LEVEL_NAMES[Math.min(n - 1, LEVEL_NAMES.length - 1)], into: Math.max(0, points) % LEVEL_SIZE };
};
type Medal = "gold" | "silver" | "bronze";
/** Gold 90%+ over 10+ answers, silver 80%+ over 5+, bronze 60%+ over 3+. */
export function medalOf(r: Pick<InsightRow, "pct" | "answered">): Medal | null {
  if (r.pct == null) return null;
  if (r.answered >= 10 && r.pct >= 90) return "gold";
  if (r.answered >= 5 && r.pct >= 80) return "silver";
  if (r.answered >= 3 && r.pct >= 60) return "bronze";
  return null;
}
const MEDAL: Record<Medal, { emoji: string; label: string }> = { gold: { emoji: "🥇", label: "Gold" }, silver: { emoji: "🥈", label: "Silver" }, bronze: { emoji: "🥉", label: "Bronze" } };
export const RULES = "Medals: gold 90%+ over 10+ answers, silver 80%+ over 5+, bronze 60%+ over 3+. A level is every 50 points. Charts use topics with 3+ answers.";

/** Read which tiles a pupil can see, and toggle them (tutor only). */
export function useShares(studentId: string) {
  const [shared, setShared] = useState<string[] | null>(null);
  const load = () => supabase.from("insight_shares").select("tile").eq("student_id", studentId)
    .then(({ data }) => setShared(((data as { tile: string }[] | null) ?? []).map((r) => r.tile)));
  useEffect(() => { if (studentId) void load(); }, [studentId]);
  async function toggle(tile: string) {
    const on = (shared ?? []).includes(tile);
    setShared((s) => (on ? (s ?? []).filter((t) => t !== tile) : [...(s ?? []), tile]));
    const { error } = on
      ? await supabase.from("insight_shares").delete().eq("student_id", studentId).eq("tile", tile)
      : await supabase.from("insight_shares").insert({ student_id: studentId, tile });
    void load();
    return !error;
  }
  return { shared, toggle, reload: load };
}

/** One tile: its chart, and for William the "Send to him" toggle. */
export function ChartTile({ tile, rows, points, audience, shared, onToggle, name = "him" }: {
  tile: TileKey; rows: InsightRow[]; points: number; audience: Audience; shared?: boolean; onToggle?: () => void; name?: string;
}) {
  const def = TILES.find((t) => t.key === tile)!;
  return (
    <section className={`${card} flex flex-col`} aria-label={audience === "pupil" ? def.pupil : def.tutor}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="font-medium"><span aria-hidden>{def.emoji} </span>{audience === "pupil" ? def.pupil : def.tutor}</h3>
        {audience === "tutor" && onToggle && (
          <button type="button" className={`${shared ? btnGhost : btn} shrink-0 !min-h-[36px] !px-3`} aria-pressed={!!shared} onClick={onToggle}>
            {shared ? "Sent ✓ (take back)" : `Send to ${name}`}
          </button>
        )}
      </div>
      <div className="flex-1">{BODY[tile]({ rows, points, audience })}</div>
    </section>
  );
}

type BodyProps = { rows: InsightRow[]; points: number; audience: Audience };
const you = (a: Audience, pupil: string, tutor: string) => (a === "pupil" ? pupil : tutor);
const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;
const tried = (rows: InsightRow[]) => rows.filter((r) => r.answered >= 3);

const BODY: Record<TileKey, (p: BodyProps) => ReactNode> = {
  // Raw counts first: how many questions in each area.
  counts: ({ rows, audience }) => {
    const subjects = [...new Set(rows.map((r) => r.subject))];
    const by = subjects.map((s) => ({ s, n: rows.filter((r) => r.subject === s).reduce((a, r) => a + r.answered, 0), strands: [...new Set(rows.filter((r) => r.subject === s && r.answered).map((r) => r.strand))].map((st) => ({ st, n: rows.filter((r) => r.subject === s && r.strand === st).reduce((a, r) => a + r.answered, 0) })) }))
      .filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
    const total = by.reduce((a, x) => a + x.n, 0);
    if (!total) return <Empty>{you(audience, "Answer some questions in a lesson or a game and your counts start here.", "No answers yet.")}</Empty>;
    return (
      <div>
        <p><span className="text-3xl font-semibold tabular-nums">{total}</span> <span className="text-sm text-muted-foreground">questions answered</span></p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {by.map((x) => (
            <li key={x.s} className="rounded-md border border-border bg-background p-2">
              <p className="text-sm"><span className="font-semibold tabular-nums">{x.n}</span> {x.s}</p>
              <p className="text-xs text-muted-foreground">{x.strands.map((y) => `${y.n} ${y.st.toLowerCase()}`).join(" · ")}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  },

  level: ({ points, audience }) => {
    const l = levelOf(points);
    const pct = Math.round((l.into / LEVEL_SIZE) * 100);
    return (
      <div>
        <p className="text-3xl font-semibold">Level {l.n} <span className="text-lg font-medium text-primary">{l.name}</span></p>
        <p className="text-sm text-muted-foreground">{points} points</p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-border" role="progressbar" aria-label={`Progress to level ${l.n + 1}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(pct, 2)}%` }} />
        </div>
        <p className="mt-1 text-sm">{LEVEL_SIZE - l.into} {you(audience, "more points to", "points to")} level {l.n + 1}</p>
      </div>
    );
  },

  medals: ({ rows, audience }) => {
    const won = rows.map((r) => ({ r, m: medalOf(r) })).filter((x) => x.m) as { r: InsightRow; m: Medal }[];
    const count = (m: Medal) => won.filter((x) => x.m === m).length;
    // The closest topic to its next medal: a nudge, not a lecture.
    const next = tried(rows).filter((r) => medalOf(r) !== "gold").sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))[0];
    return (
      <div>
        <div className="flex gap-4">
          {(["gold", "silver", "bronze"] as Medal[]).map((m) => (
            <p key={m} className="text-center"><span className="block text-3xl" aria-hidden>{MEDAL[m].emoji}</span><span className="text-lg font-semibold tabular-nums">{count(m)}</span><span className="block text-xs text-muted-foreground">{MEDAL[m].label}</span></p>
          ))}
        </div>
        {won.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1">
            {won.sort((a, b) => ["gold", "silver", "bronze"].indexOf(a.m) - ["gold", "silver", "bronze"].indexOf(b.m)).map(({ r, m }) => (
              <li key={r.key} className="rounded-full border border-border bg-background px-2 py-0.5 text-xs"><span aria-label={MEDAL[m].label}>{MEDAL[m].emoji}</span> {r.title}</li>
            ))}
          </ul>
        ) : <Empty>{you(audience, "No medals yet. Get 6 out of 10 right on a topic for your first bronze!", "No medals yet.")}</Empty>}
        {next && <p className="mt-2 text-sm">{you(audience, "Closest to the next medal: ", "Closest to its next medal: ")}<span className="font-medium">{next.title}</span> ({next.pct}%)</p>}
      </div>
    );
  },

  strands: ({ rows, audience }) => {
    const by = new Map<string, { n: number; ok: number }>();
    for (const r of rows) { if (!r.answered) continue; const k = r.strand || r.subject; const t = by.get(k) ?? { n: 0, ok: 0 }; t.n += r.answered; t.ok += r.correct; by.set(k, t); }
    const list = [...by].filter(([, t]) => t.n >= 3).map(([k, t]) => ({ k, n: t.n, pct: Math.round((t.ok / t.n) * 100) })).sort((a, b) => b.pct - a.pct);
    if (!list.length) return <Empty>{you(audience, "Answer 3 questions in an area to see your bar.", "Not enough answers yet (3 per area).")}</Empty>;
    return (
      <ul className="space-y-2">
        {list.map((x) => (
          <li key={x.k} title={`${x.k}: ${x.pct}% of ${x.n}`}>
            <div className="flex justify-between text-sm"><span>{x.k}</span><span className="tabular-nums"><span className="font-medium">{x.pct}%</span> <span className="text-xs text-muted-foreground">of {x.n}</span></span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-border" role="img" aria-label={`${x.k}: ${x.pct}% right`}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(x.pct, 2)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    );
  },

  speed: ({ rows, audience }) => <SpeedChart rows={tried(rows).filter((r) => r.secs != null)} audience={audience} />,

  rising: ({ rows, audience }) => {
    const list = rows.filter((r) => r.recentPct != null && r.pct != null && r.recentN >= 5 && r.answered > r.recentN)
      .map((r) => ({ r, d: r.recentPct! - r.pct! })).sort((a, b) => b.d - a.d).slice(0, 5);
    if (!list.length) return <Empty>{you(audience, "Keep going: once a topic has more than 10 answers, you'll see if your last 10 beat your average.", "Shows once a topic has more than 10 answers (last 10 against all time).")}</Empty>;
    return (
      <div>
        <p className="mb-2 flex gap-3 text-xs text-muted-foreground"><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-slate-400 align-middle" aria-hidden />All time</span><span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-primary align-middle" aria-hidden />Last 10</span></p>
        <ul className="space-y-2">
          {list.map(({ r, d }) => (
            <li key={r.key} title={`${r.title}: ${r.pct}% all time, ${r.recentPct}% in the last 10`}>
              <div className="flex justify-between text-sm"><span>{r.title}</span><span className={`tabular-nums font-medium ${d > 0 ? "text-emerald-800" : d < 0 ? "text-red-800" : ""}`}>{d > 0 ? `↑ ${d}` : d < 0 ? `↓ ${-d}` : "="}</span></div>
              <div className="relative mt-1 h-3 rounded-full bg-border" role="img" aria-label={`${r.pct}% all time, ${r.recentPct}% last 10`}>
                <span className="absolute top-0 h-3 rounded-full bg-primary/25" style={{ left: `${Math.min(r.pct!, r.recentPct!)}%`, width: `${Math.abs(d)}%` }} />
                <span className="absolute -top-0.5 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-card bg-slate-400" style={{ left: `${r.pct}%` }} />
                <span className="absolute -top-0.5 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-card bg-primary" style={{ left: `${r.recentPct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  },
};

/** Each topic is a dot: across is how long a question takes, up is how often it's right. Top left is the goal. */
function SpeedChart({ rows, audience }: { rows: InsightRow[]; audience: Audience }) {
  const [hover, setHover] = useState<string | null>(null);
  if (!rows.length) return <Empty>{you(audience, "Answer 3 questions on a topic to put it on the chart.", "Not enough timed answers yet (3 per topic).")}</Empty>;
  const W = 320, H = 214, L = 36, B = 28, T = 24, R = 10;
  const maxS = Math.max(10, ...rows.map((r) => r.secs!)) * 1.1;
  const x = (s: number) => L + (s / maxS) * (W - L - R), y = (p: number) => T + (1 - p / 100) * (H - T - B);
  const midS = [...rows.map((r) => r.secs!)].sort((a, b) => a - b)[Math.floor(rows.length / 2)];
  const fastRight = rows.filter((r) => r.secs! <= midS && (r.pct ?? 0) >= 80);
  const shown = rows.find((r) => r.key === hover);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-md" role="img" aria-label={`Speed and accuracy for ${rows.length} topics`}>
        <rect x={L} y={y(100)} width={x(midS) - L} height={y(80) - y(100)} fill="hsl(var(--primary))" fillOpacity={0.08} />
        <text x={L + 2} y={T - 8} fontSize={10} fill="currentColor" opacity={0.8}>⚡ fast and right (shaded corner)</text>
        <line x1={L} y1={y(80)} x2={W - R} y2={y(80)} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
        <line x1={x(midS)} y1={T} x2={x(midS)} y2={H - B} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="currentColor" strokeOpacity={0.4} />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="currentColor" strokeOpacity={0.4} />
        {[0, 50, 100].map((p) => <text key={p} x={L - 4} y={y(p) + 3} fontSize={10} textAnchor="end" fill="currentColor" opacity={0.7}>{p}%</text>)}
        <text x={L} y={H - 8} fontSize={10} fill="currentColor" opacity={0.7}>0s</text>
        <text x={W - R} y={H - 8} fontSize={10} textAnchor="end" fill="currentColor" opacity={0.7}>{Math.round(maxS)}s each</text>
        {rows.map((r) => (
          <g key={r.key} onMouseEnter={() => setHover(r.key)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === r.key ? null : r.key)} style={{ cursor: "pointer" }}>
            <circle cx={x(r.secs!)} cy={y(r.pct ?? 0)} r={14} fill="transparent" />
            <circle cx={x(r.secs!)} cy={y(r.pct ?? 0)} r={hover === r.key ? 7 : 5} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2}>
              <title>{`${r.title}: ${r.pct}% right, ${r.secs}s each`}</title>
            </circle>
          </g>
        ))}
      </svg>
      <p className="min-h-[1.25rem] text-sm" aria-live="polite">{shown ? <><span className="font-medium">{shown.title}</span>: {shown.pct}% right, {shown.secs}s each</> : <span className="text-muted-foreground">{you(audience, "Tap a dot to see the topic.", "Hover or tap a dot.")}</span>}</p>
      <p className="mt-1 text-sm">{fastRight.length ? <>Fast and right: <span className="font-medium">{fastRight.map((r) => r.title).join(", ")}</span></> : you(audience, "Aim for the top left corner: right, and quick.", "Nothing in the fast-and-right corner yet.")}</p>
      <details className="mt-1 text-xs text-muted-foreground"><summary className="cursor-pointer py-1">See the numbers</summary>
        <ul>{rows.map((r) => <li key={r.key}>{r.title}: {r.pct}% of {r.answered}, {r.secs}s each</li>)}</ul>
      </details>
    </div>
  );
}

/** The chart tiles for William, with Send toggles. The counts tile sits at the top of Insights, so it's skipped here. */
export function ChartsForTutor({ rows, points, name, shares }: { rows: InsightRow[]; points: number; name: string; shares: ReturnType<typeof useShares> }) {
  const { shared, toggle } = shares;
  const [err, setErr] = useState(false);
  return (
    <section aria-label="Charts" className="space-y-3">
      <div>
        <h2 className="font-medium">Charts</h2>
        <p className="text-sm text-muted-foreground">Press Send to put a chart in "My data" on {name}'s dashboard; take it back any time. {RULES}</p>
        {shared && <p className="text-sm">{shared.length ? `On his dashboard: ${TILES.filter((t) => shared.includes(t.key)).map((t) => t.tutor).join(", ")}` : "None sent yet."}</p>}
        {err && <p role="alert" className="text-sm text-red-700">That didn't save. Try again.</p>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {TILES.filter((t) => t.key !== "counts").map((t) => (
          <ChartTile key={t.key} tile={t.key} rows={rows} points={points} audience="tutor" name={name}
            shared={(shared ?? []).includes(t.key)} onToggle={async () => setErr(!(await toggle(t.key)))} />
        ))}
      </div>
    </section>
  );
}

/** "My data" on his dashboard: only the tiles William has sent. Nothing shows until he sends one. */
export function MyData({ rows, points, shared }: { rows: InsightRow[]; points: number; shared: string[] }) {
  const tiles = TILES.filter((t) => shared.includes(t.key));
  if (!tiles.length) return null;
  return (
    <section className="mt-6" aria-label="My data">
      <h2 className="mb-2 font-medium">My data</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tiles.map((t) => <ChartTile key={t.key} tile={t.key} rows={rows} points={points} audience="pupil" />)}
      </div>
    </section>
  );
}
