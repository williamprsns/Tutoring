// Charts of a pupil's own data. William sees every tile in Insights with a "Send to him" toggle;
// the pupil sees only the tiles William has sent, in "My data" on his dashboard. Same component, two voices.
// Colour does the talking: green right/quick, amber getting there, red needs work, grey not enough answers yet.
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { btn, btnGhost, card } from "./ui";
import type { InsightRow } from "./Insights";

export type Audience = "tutor" | "pupil";
export type TileKey = "counts" | "points" | "level" | "strands" | "time" | "progress";

/** Every chart tile, in the order they appear in Insights and on his dashboard. */
export const TILES: { key: TileKey; tutor: string; pupil: string; emoji: string }[] = [
  { key: "counts", tutor: "Questions by area", pupil: "Questions you've answered", emoji: "🧮" },
  { key: "points", tutor: "How points work", pupil: "How you earn points", emoji: "🧾" },
  { key: "level", tutor: "Points and level", pupil: "Your level", emoji: "🚀" },
  { key: "strands", tutor: "Accuracy by area", pupil: "How accurate you are", emoji: "🎯" },
  { key: "time", tutor: "Time per question", pupil: "How quick you are", emoji: "⏱" },
  { key: "progress", tutor: "Progress over time", pupil: "Your progress", emoji: "📈" },
];

/** Points and answers per day, from the pupil_progress function. */
export type Progress = {
  points: { lessons: number; games: number; homework: number };
  days: { d: string; lesson_n: number; lesson_ok: number; game_n: number; game_ok: number; lesson_pts?: number; game_pts?: number }[];
};
export function useProgress(studentId: string | null | undefined) {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => {
    if (!studentId) return;
    supabase.rpc("pupil_progress", { p_student: studentId }).then(({ data }) => setP((data as Progress | null) ?? null));
  }, [studentId]);
  return p;
}
export const totalPoints = (p: Progress | null) => (p ? p.points.lessons + p.points.games + p.points.homework : 0);

// ---------- the rules behind the tiles (stated once, shown in Insights) ----------
const LEVEL_NAMES = ["Rookie", "Explorer", "Challenger", "Ace", "Champion", "Legend", "Master", "Grandmaster", "Mastermind", "Pre-Test Ready"];
export const LEVEL_COUNT = LEVEL_NAMES.length;
/** Points needed to reach each level (level 1 at 0, level 2 at 100, then 150, 200… more each time). */
export const LEVEL_STARTS = LEVEL_NAMES.map((_, i) => { let start = 0, step = 100; for (let k = 0; k < i; k++) { start += step; step += 50; } return start; });
/** Each level needs 50 more points than the last: 100 to reach level 2, then 150 more, 200 more… */
export const levelOf = (points: number) => {
  let n = 1, start = 0, step = 100;
  while (points >= start + step) { start += step; step += 50; n++; }
  return { n, name: LEVEL_NAMES[Math.min(n - 1, LEVEL_NAMES.length - 1)], into: points - start, size: step };
};
export const RULES = "Points: a right answer in a lesson earns its school year's points (Year 4 = 4, Year 5 = 5, Year 6 = 6, Year 7 = 8); a right answer in a game earns 3; marked homework adds its points. Colours need 3 answers in an area.";

/** One number per topic that weighs accuracy by how much evidence there is: (right + 1) / (answered + 2).
 *  17/17 scores 95, 7/7 scores 89, 2/2 scores 75, 1/1 scores 67; so a long run of right answers ranks above a lucky couple. */
export const scoreOf = (ok: number, n: number) => (n ? Math.round(((ok + 1) / (n + 2)) * 100) : null);
export const scoreClass = (score: number | null) =>
  score == null ? "bg-slate-100 text-slate-800 border-slate-200"
    : score >= 80 ? "bg-emerald-100 text-emerald-950 border-emerald-300"
      : score >= 55 ? "bg-amber-100 text-amber-950 border-amber-300" : "bg-red-100 text-red-950 border-red-300";
const accClass = (pct: number | null, n: number) =>
  n < 3 || pct == null ? "bg-slate-100 text-slate-800 border-slate-200"
    : pct >= 80 ? "bg-emerald-100 text-emerald-950 border-emerald-300"
      : pct >= 50 ? "bg-amber-100 text-amber-950 border-amber-300" : "bg-red-100 text-red-950 border-red-300";
/** Quick under 20 s a question, steady up to 45 s, slow after that. */
const timeClass = (s: number | null) => s == null ? "bg-slate-100 text-slate-800 border-slate-200"
  : s <= 20 ? "bg-emerald-100 text-emerald-950 border-emerald-300" : s <= 45 ? "bg-sky-100 text-sky-950 border-sky-300" : "bg-orange-100 text-orange-950 border-orange-300";
/** 21.6s, or 2m 50s once it's over a minute. */
export const fmtSecs = (s: number) => (s < 60 ? `${Math.round(s * 10) / 10}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`);
const timeWord = (s: number | null) => (s == null ? "" : s <= 20 ? "quick" : s <= 45 ? "steady" : "slow");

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
export function ChartTile({ tile, rows, progress, audience, shared, onToggle, name = "him" }: {
  tile: TileKey; rows: InsightRow[]; progress: Progress | null; audience: Audience; shared?: boolean; onToggle?: () => void; name?: string;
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
      <div className="flex-1">{BODY[tile]({ rows, progress, audience })}</div>
    </section>
  );
}

type BodyProps = { rows: InsightRow[]; progress: Progress | null; audience: Audience };
const you = (a: Audience, pupil: string, tutor: string) => (a === "pupil" ? pupil : tutor);
const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

/** Areas (strands) with their totals, biggest first. */
function areas(rows: InsightRow[]) {
  const by = new Map<string, { subject: string; n: number; ok: number; lessons: number; games: number; work: number; ms: number; timed: number }>();
  for (const r of rows) {
    if (!r.answered) continue;
    const k = r.strand || r.subject;
    const t = by.get(k) ?? { subject: r.subject, n: 0, ok: 0, lessons: 0, games: 0, work: 0, ms: 0, timed: 0 };
    t.n += r.answered; t.ok += r.correct; t.lessons += r.lessons; t.games += r.games; t.work += r.work;
    if (r.secs != null) { t.ms += r.secs * r.answered; t.timed += r.answered; }
    by.set(k, t);
  }
  return [...by].map(([k, t]) => ({ k, ...t, pct: t.n ? Math.round((t.ok / t.n) * 100) : null, secs: t.timed ? Math.round((t.ms / t.timed) * 10) / 10 : null }))
    .sort((a, b) => b.n - a.n);
}

/** Where answers came from, as three small counts. */
export function Sources({ lessons, games, work, className = "" }: { lessons: number; games: number; work: number; className?: string }) {
  const bits = [lessons > 0 && ["📚", lessons, "in lessons"], games > 0 && ["🎮", games, "in games"], work > 0 && ["📝", work, "in homework"]].filter(Boolean) as [string, number, string][];
  if (!bits.length) return null;
  return (
    <span className={`flex flex-wrap gap-x-2 text-xs ${className}`}>
      {bits.map(([e, n, l]) => <span key={l} title={`${n} ${l}`}><span aria-hidden>{e}</span> {n}<span className="sr-only"> {l}</span></span>)}
    </span>
  );
}

/** The journey: a winding path through all ten levels, ticked where he's been, a ring for how far through this one, and the finish. */
function LevelPath({ points, audience }: { points: number; audience: Audience }) {
  const l = levelOf(points);
  const cur = Math.min(l.n, LEVEL_COUNT);
  // Two rows of five, the second running back the other way, joined by a bend.
  const pos = LEVEL_NAMES.map((_, i) => (i < 5 ? { x: 52 + i * 104, y: 46 } : { x: 52 + (9 - i) * 104, y: 156 }));
  const d = `M ${pos[0].x} ${pos[0].y} ` + pos.slice(1).map((p, i) => (i === 4 ? `C 540 46, 540 156, ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
  const ring = (frac: number) => { const r = 19, c = 2 * Math.PI * r; return { r, c, off: c * (1 - frac) }; };
  const finish = LEVEL_STARTS[LEVEL_COUNT - 1];
  return (
    <figure className="mt-4">
      <svg viewBox="0 0 560 210" className="w-full" role="img" aria-label={`Level ${cur} of ${LEVEL_COUNT}. ${LEVEL_NAMES.slice(0, cur - 1).join(", ")} passed. ${finish - points > 0 ? `${finish - points} points to ${LEVEL_NAMES[LEVEL_COUNT - 1]}.` : "Journey complete."}`}>
        <path d={d} fill="none" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 10" />
        {LEVEL_NAMES.map((name, i) => {
          const n = i + 1, p = pos[i], done = n < cur, here = n === cur, last = n === LEVEL_COUNT;
          const g = ring(here ? l.into / l.size : 0);
          return (
            <g key={name}>
              {here && <circle cx={p.x} cy={p.y} r={g.r} fill="none" stroke="#e2e8f0" strokeWidth="5" />}
              {here && <circle cx={p.x} cy={p.y} r={g.r} fill="none" stroke="#1e3a5f" strokeWidth="5" strokeLinecap="round" strokeDasharray={g.c} strokeDashoffset={g.off} transform={`rotate(-90 ${p.x} ${p.y})`} />}
              <circle cx={p.x} cy={p.y} r={here ? 14 : 15} fill={done ? "#16a34a" : here ? "#1e3a5f" : last ? "#fef3c7" : "#fff"} stroke={done ? "#16a34a" : last ? "#d97706" : "#94a3b8"} strokeWidth="2" />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={done || here ? "#fff" : last ? "#92400e" : "#475569"}>{done ? "✓" : last ? "🏆" : n}</text>
              <text x={p.x} y={p.y + 36} textAnchor="middle" fontSize="11" fontWeight={here ? 700 : 400} fill={here ? "#1e3a5f" : done ? "#166534" : "#64748b"}>{name}</text>
              <text x={p.x} y={p.y + 49} textAnchor="middle" fontSize="9.5" fontWeight={done ? 600 : 400} fill={done ? "#15803d" : here ? "#1e3a5f" : "#94a3b8"}>{LEVEL_STARTS[i]} pts{done ? " ✓" : ""}</text>
              {here && <text x={p.x} y={p.y - 25} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e3a5f">{you(audience, "You're here", "Here")}</text>}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-xs text-muted-foreground">
        {cur >= LEVEL_COUNT ? you(audience, "You've reached Pre-Test Ready. Amazing!", "He's reached Pre-Test Ready.")
          : you(audience, `${cur - 1} level${cur === 2 ? "" : "s"} done, ${LEVEL_COUNT - cur} to go. ${finish - points} more points and you're Pre-Test Ready 🏆`,
              `${cur - 1} level${cur === 2 ? "" : "s"} passed of ${LEVEL_COUNT}; ${finish - points} points to the last, Pre-Test Ready.`)}
      </figcaption>
    </figure>
  );
}

/** Games only began saving every answer on Saturday 12 December 2026 at 5pm, so earlier play isn't counted. Shown to both of them. */
function GamesNote({ audience }: { audience: Audience }) {
  return (
    <p className="mt-3 rounded-md border border-violet-200 bg-violet-50 p-2 text-xs text-violet-950">
      🎮 {you(audience,
        "Games have been saving every answer since Saturday 12 December 2026 at 5pm. Games you played before then aren't counted here, so if it looks like fewer than you played, that's why. Everything from now on counts!",
        "Games have saved every answer since Saturday 12 December 2026 at 5pm. Games played before then weren't saved, so they aren't counted here.")}
    </p>
  );
}

const BODY: Record<TileKey, (p: BodyProps) => ReactNode> = {
  counts: ({ rows, audience }) => {
    const list = areas(rows);
    const total = list.reduce((a, x) => a + x.n, 0);
    if (!total) return <Empty>{you(audience, "Answer some questions in a lesson or a game and your counts start here.", "No answers yet.")}</Empty>;
    const lessons = list.reduce((a, x) => a + x.lessons, 0), games = list.reduce((a, x) => a + x.games, 0), work = list.reduce((a, x) => a + x.work, 0);
    const max = Math.max(...list.map((x) => x.n));
    return (
      <div>
        <p className="flex flex-wrap items-baseline gap-x-3"><span className="text-3xl font-semibold tabular-nums">{total}</span><span className="text-sm text-muted-foreground">questions answered</span>
          <Sources lessons={lessons} games={games} work={work} className="text-sm" /></p>
        <ul className="mt-3 space-y-1.5">
          {list.map((x) => (
            <li key={x.k} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-2 text-sm" title={`${x.k}: ${x.n} questions`}>
              <span className="truncate">{x.k}</span>
              <span className="flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${x.n} questions: ${x.lessons} in lessons, ${x.games} in games, ${x.work} in homework`}>
                <span className="bg-primary" style={{ width: `${(x.lessons / max) * 100}%` }} />
                <span className="bg-violet-500" style={{ width: `${(x.games / max) * 100}%` }} />
                <span className="bg-teal-500" style={{ width: `${(x.work / max) * 100}%` }} />
              </span>
              <span className="w-8 text-right tabular-nums">{x.n}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-primary align-middle" aria-hidden />Lessons</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-violet-500 align-middle" aria-hidden />Games</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-teal-500 align-middle" aria-hidden />Homework</span>
        </p>
        <GamesNote audience={audience} />
      </div>
    );
  },

  points: ({ audience }) => {
    const row = (what: string, eq: string, ex: string) => (
      <li className="grid grid-cols-[1fr_auto] items-baseline gap-2 rounded-md border border-border bg-background px-3 py-2">
        <span className="text-sm">{what}<span className="block text-xs text-muted-foreground">{ex}</span></span>
        <span className="font-mono text-sm font-semibold tabular-nums">{eq}</span>
      </li>
    );
    return (
      <div>
        <p className="text-sm">{you(audience, "Every right answer earns points, and harder questions earn more. Points add up to your level.", "Every right answer earns points, weighted by difficulty; points add up to his level.")}</p>
        <ul className="mt-3 space-y-2">
          {row("Right answer in a lesson", "= the question's year", "Year 4 → 4 · Year 5 → 5 · Year 6 → 6 · Year 7 → 8 · Year 8 → 10")}
          {row("Right answer in a game", "= 3", "every game question")}
          {row("Homework", "= its marks", "added when it's marked")}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">{you(audience, "Example: a Year 5 question and a Year 7 Challenge, both right: 5 + 8 = 13 points.", "Example: a Year 5 question and a Year 7 Challenge, both right: 5 + 8 = 13 points.")}</p>
      </div>
    );
  },

  level: ({ progress, audience }) => {
    if (!progress) return <Empty>Loading…</Empty>;
    const points = totalPoints(progress);
    const l = levelOf(points);
    const pct = Math.round((l.into / l.size) * 100);
    const { lessons, games, homework } = progress.points;
    const lessonOk = progress.days.reduce((t, d) => t + d.lesson_ok, 0), gameOk = progress.days.reduce((t, d) => t + d.game_ok, 0);
    return (
      <div>
        <p className="text-3xl font-semibold">Level {l.n} <span className="text-lg font-medium text-primary">{l.name}</span></p>
        <p className="text-sm"><span className="font-semibold tabular-nums">{points}</span> <span className="text-muted-foreground">points</span></p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label={`Progress to level ${l.n + 1}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(pct, 2)}%` }} />
        </div>
        <p className="mt-1 text-sm">{l.size - l.into} {you(audience, "more points to", "points to")} level {l.n + 1}</p>
        <LevelPath points={points} audience={audience} />
        <ul className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {([["📚", "from lessons", lessons, `${lessonOk} right answer${lessonOk === 1 ? "" : "s"}`], ["🎮", "from games", games, `${gameOk} right answer${gameOk === 1 ? "" : "s"}, 3 each`], ["📝", "from homework", homework, ""]] as const).map(([e, label, n, sub]) => (
            <li key={label} className="rounded-md border border-border bg-background p-2"><span className="block text-lg" aria-hidden>{e}</span><span className="block text-sm font-semibold tabular-nums">{n} pts</span>{label}{sub && <span className="block text-[11px] text-muted-foreground">{sub}</span>}</li>
          ))}
        </ul>
      </div>
    );
  },

  strands: ({ rows, audience }) => {
    const list = areas(rows).map((x) => ({ ...x, score: scoreOf(x.ok, x.n) })).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.n - a.n);
    if (!list.length) return <Empty>{you(audience, "Answer 3 questions in an area to colour it in.", "No answers yet.")}</Empty>;
    return (
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {list.map((x) => (
          <li key={x.k} className={`rounded-lg border p-2 ${scoreClass(x.score)}`} title={`${x.k}: score ${x.score}, ${x.ok} right out of ${x.n}`}>
            <span className="block text-2xl font-semibold tabular-nums">{x.score}</span>
            <span className="block text-sm leading-tight">{x.k}</span>
            <span className="block text-xs opacity-75">{x.ok}/{x.n} right</span>
          </li>
        ))}
      </ul>
    );
  },

  time: ({ rows, audience }) => {
    const list = areas(rows).filter((x) => x.secs != null).sort((a, b) => (a.secs ?? 0) - (b.secs ?? 0));
    if (!list.length) return <Empty>{you(audience, "Answer a few questions to see how quick you are.", "No timed answers yet.")}</Empty>;
    return (
      <div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {list.map((x) => (
            <li key={x.k} className={`rounded-lg border p-2 ${timeClass(x.secs)}`} title={`${x.k}: ${fmtSecs(x.secs!)} a question`}>
              <span className="block text-2xl font-semibold tabular-nums">{fmtSecs(x.secs!)}</span>
              <span className="block text-sm leading-tight">{x.k}</span>
              <span className="block text-xs opacity-75">{timeWord(x.secs)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Average time a question. Green under 20 s, blue up to 45 s, orange over 45 s.</p>
      </div>
    );
  },

  progress: ({ progress, audience }) => {
    const days = progress?.days ?? [];
    if (!progress) return <Empty>Loading…</Empty>;
    if (!days.length) return <Empty>{you(audience, "Your progress shows here after your first lesson or game.", "Nothing yet.")}</Empty>;
    // Points each day as bars (lessons, games): harder questions earn more, so taller bars mean real progress, not just more questions.
    const lp = (d: (typeof days)[number]) => d.lesson_pts ?? d.lesson_ok * 5, gp = (d: (typeof days)[number]) => d.game_pts ?? d.game_ok * 3;
    const W = 320, H = 170, L = 28, R = 28, T = 14, B = 26;
    const maxN = Math.max(...days.map((d) => lp(d) + gp(d)), 1);
    const bw = Math.min(36, (W - L - R) / days.length - 6);
    const x = (i: number) => L + ((i + 0.5) * (W - L - R)) / days.length;
    const yN = (n: number) => H - B - (n / maxN) * (H - T - B);
    const yP = (p: number) => H - B - (p / 100) * (H - T - B);
    const acc = days.map((d) => { const n = d.lesson_n + d.game_n; return n ? Math.round(((d.lesson_ok + d.game_ok) / n) * 100) : null; });
    const label = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const pts = acc.map((p, i) => (p == null ? null : `${x(i)},${yP(p)}`)).filter(Boolean).join(" ");
    return (
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-md" role="img" aria-label={days.map((d, i) => `${label(d.d)}: ${lp(d) + gp(d)} points (${lp(d)} from lessons, ${gp(d)} from games), ${acc[i]}% right`).join("; ")}>
          <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="currentColor" strokeOpacity={0.3} />
          {[0, 50, 100].map((p) => <text key={p} x={W - R + 4} y={yP(p) + 3} fontSize={9} fill="currentColor" opacity={0.6}>{p}%</text>)}
          {days.map((d, i) => (
            <g key={d.d}>
              <rect x={x(i) - bw / 2} y={yN(lp(d))} width={bw} height={H - B - yN(lp(d))} rx={3} fill="hsl(var(--primary))" opacity={0.85}><title>{`${lp(d)} points from lessons`}</title></rect>
              <rect x={x(i) - bw / 2} y={yN(lp(d) + gp(d))} width={bw} height={yN(lp(d)) - yN(lp(d) + gp(d))} rx={3} fill="#8b5cf6" opacity={0.85}><title>{`${gp(d)} points from games`}</title></rect>
              <text x={x(i)} y={H - 10} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>{label(d.d)}</text>
              <text x={x(i)} y={yN(lp(d) + gp(d)) - 3} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.8}>{lp(d) + gp(d)} pts</text>
            </g>
          ))}
          {pts && <polyline points={pts} fill="none" stroke="#059669" strokeWidth={2.5} />}
          {acc.map((p, i) => p == null ? null : <circle key={i} cx={x(i)} cy={yP(p)} r={4} fill="#059669" stroke="hsl(var(--card))" strokeWidth={1.5}><title>{`${label(days[i].d)}: ${p}% right`}</title></circle>)}
        </svg>
        <p className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-primary align-middle" aria-hidden />Points from lessons</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-violet-500 align-middle" aria-hidden />Points from games</span>
          <span><span className="mr-1 inline-block h-0.5 w-3 bg-emerald-600 align-middle" aria-hidden />% right that day</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{you(audience, "Each bar is the points you earned that day. Harder questions earn more, so taller bars mean you're tackling tougher stuff.", "Each bar is the day's points; harder questions earn more, so the bars grow as the work gets harder, not just as he answers more.")}</p>
      </div>
    );
  },
};

/** The chart tiles for William, with Send toggles. The counts tile sits at the top of Insights, so it's skipped here. */
export function ChartsForTutor({ rows, progress, name, shares }: { rows: InsightRow[]; progress: Progress | null; name: string; shares: ReturnType<typeof useShares> }) {
  const { shared, toggle } = shares;
  const [err, setErr] = useState(false);
  return (
    <section aria-label="Charts" className="space-y-3">
      <div>
        <h2 className="font-medium">Charts</h2>
        <p className="text-sm text-muted-foreground">Press Send to put a chart in "My data" on {name}'s dashboard; take it back any time. {RULES}</p>
        {shared && <p className="text-sm">{TILES.some((t) => shared.includes(t.key)) ? `On his dashboard: ${TILES.filter((t) => shared.includes(t.key)).map((t) => t.tutor).join(", ")}` : "None sent yet."}</p>}
        {err && <p role="alert" className="text-sm text-red-700">That didn't save. Try again.</p>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {TILES.filter((t) => t.key !== "counts").map((t) => (
          <ChartTile key={t.key} tile={t.key} rows={rows} progress={progress} audience="tutor" name={name}
            shared={(shared ?? []).includes(t.key)} onToggle={async () => setErr(!(await toggle(t.key)))} />
        ))}
      </div>
    </section>
  );
}

/** "My data" on his dashboard: only the tiles William has sent. Nothing shows until he sends one. */
export function MyData({ rows, progress, shared }: { rows: InsightRow[]; progress: Progress | null; shared: string[] }) {
  const tiles = TILES.filter((t) => shared.includes(t.key));
  if (!tiles.length) return null;
  return (
    <section className="mt-6" aria-label="My data">
      <h2 className="mb-2 font-medium">My data</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tiles.map((t) => <ChartTile key={t.key} tile={t.key} rows={rows} progress={progress} audience="pupil" />)}
      </div>
    </section>
  );
}
