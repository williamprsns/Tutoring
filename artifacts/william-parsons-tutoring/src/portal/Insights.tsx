import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import type { Skill, TopicStat } from "./types";
import { card, Loading } from "./ui";
import { RAG_CLASS, ragOf, TOPICS, topicByKey, topicTitle, type TopicDef } from "./data";
import { ChartTile, ChartsForTutor, useShares } from "./Charts";

export type InsightRow = Row;
type Row = {
  key: string; def: TopicDef | undefined; title: string; subject: string; strand: string;
  answered: number; correct: number; pct: number | null; recentPct: number | null; recentN: number;
  games: number; work: number; secs: number | null; rag: "green" | "amber" | "red" | "none"; lastAt: string | null;
};

export function useTopicStats(studentId: string) {
  const [stats, setStats] = useState<TopicStat[] | null>(null);
  const load = async () => {
    const { data } = await supabase.rpc("topic_stats", { p_student: studentId });
    setStats((data as TopicStat[] | null) ?? []);
  };
  useEffect(() => { void load(); }, [studentId]);
  return { stats, reload: load };
}

export function buildRows(stats: TopicStat[], skills: Skill[]): Row[] {
  const keys = new Set<string>([...TOPICS.map((t) => t.key), ...stats.map((s) => s.topic_key)]);
  // Only show topics he has tiles for, or has answered questions on.
  const tileKeys = new Set(skills.map((s) => s.topic_key).filter(Boolean) as string[]);
  return [...keys]
    .filter((k) => tileKeys.has(k) || stats.some((s) => s.topic_key === k))
    .map((k) => {
      const s = stats.find((x) => x.topic_key === k);
      const def = topicByKey.get(k);
      const answered = s?.answered ?? 0, correct = s?.correct ?? 0;
      return {
        key: k, def, title: topicTitle(k), subject: def?.subject ?? s?.subject ?? "Other", strand: def?.strand ?? "",
        answered, correct, pct: answered ? Math.round((correct / answered) * 100) : null,
        recentPct: s?.recent_answered ? Math.round((s.recent_correct / s.recent_answered) * 100) : null, recentN: s?.recent_answered ?? 0,
        games: s?.game_answered ?? 0, work: s?.work_answered ?? 0, secs: s?.avg_ms ? Math.round(s.avg_ms / 100) / 10 : null,
        rag: ragOf(correct, answered), lastAt: s?.last_at ?? null,
      };
    });
}

const SUBJECT_ORDER = ["Maths", "Science", "Reasoning", "Interview", "English", "Other"];

/** Topic-by-topic performance: accuracy, recent form, speed and where the answers came from. */
export function Insights({ studentId, skills, compact = false, points = 0, name = "him" }: { studentId: string; skills: Skill[]; compact?: boolean; points?: number; name?: string }) {
  const { stats } = useTopicStats(studentId);
  const [sort, setSort] = useState<"weakest" | "curriculum" | "slowest">("weakest");
  const rows = useMemo(() => (stats ? buildRows(stats, skills) : []), [stats, skills]);
  const shares = useShares(compact ? "" : studentId);
  if (!stats) return <Loading />;

  const tried = rows.filter((r) => r.answered >= 3);
  const strongest = [...tried].filter((r) => (r.pct ?? 0) >= 70).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0) || (a.secs ?? 99) - (b.secs ?? 99)).slice(0, 3);
  const focus = [...tried].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0) || (b.secs ?? 0) - (a.secs ?? 0)).filter((r) => (r.pct ?? 100) < 80).slice(0, 3);

  if (compact) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={card}>
          <p className="mb-2 text-sm font-medium">💪 Strongest</p>
          {strongest.length ? strongest.map((r) => <p key={r.key} className="text-sm">{r.title} <span className="text-muted-foreground">· {r.pct}%</span></p>) : <p className="text-sm text-muted-foreground">Play a few games to find out!</p>}
        </div>
        <div className={card}>
          <p className="mb-2 text-sm font-medium">🎯 Next to work on</p>
          {focus.length ? focus.map((r) => <p key={r.key} className="text-sm">{r.title} <span className="text-muted-foreground">· {r.pct}%</span></p>) : <p className="text-sm text-muted-foreground">Nothing yet. Keep going!</p>}
        </div>
      </div>
    );
  }

  const sorted = (list: Row[]) => {
    if (sort === "curriculum") return [...list].sort((a, b) => TOPICS.findIndex((t) => t.key === a.key) - TOPICS.findIndex((t) => t.key === b.key));
    if (sort === "slowest") return [...list].sort((a, b) => (b.secs ?? -1) - (a.secs ?? -1));
    return [...list].sort((a, b) => (a.answered ? (a.pct ?? 0) : 101) - (b.answered ? (b.pct ?? 0) : 101));
  };

  return (
    <div className="space-y-4">
      {/* Raw data first: how many questions in each area. */}
      <ChartTile tile="counts" rows={rows} points={points} audience="tutor" name={name} shared={(shares.shared ?? []).includes("counts")} onToggle={() => void shares.toggle("counts")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={card}><p className="mb-1 text-sm font-medium">Strongest</p>{strongest.map((r) => <p key={r.key} className="text-sm">{r.title} · {r.pct}%</p>)}{!strongest.length && <p className="text-sm text-muted-foreground">{tried.length ? "Nothing at 70%+ yet" : "Not enough answers yet"}</p>}</div>
        <div className={card}><p className="mb-1 text-sm font-medium">Work on next</p>{focus.map((r) => <p key={r.key} className="text-sm">{r.title} · {r.pct}%</p>)}{!focus.length && <p className="text-sm text-muted-foreground">{tried.length ? "Nothing under 80%. Great!" : "Not enough answers yet. A few games or a live lesson will fill this in."}</p>}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Sort:</span>
        {(["weakest", "slowest", "curriculum"] as const).map((s) => (
          <button key={s} type="button" onClick={() => setSort(s)} className={`min-h-[36px] rounded-full border px-3 ${sort === s ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
            {s === "weakest" ? "Weakest first" : s === "slowest" ? "Slowest first" : "Syllabus order"}
          </button>
        ))}
      </div>
      {SUBJECT_ORDER.map((subject) => {
        const everything = sorted(rows.filter((r) => r.subject === subject));
        if (!everything.length) return null;
        // Untried topics fold into one line, so the page shows what he's actually done.
        const list = everything.filter((r) => r.answered > 0);
        const untried = everything.filter((r) => r.answered === 0);
        const answered = list.reduce((a, r) => a + r.answered, 0), correct = list.reduce((a, r) => a + r.correct, 0);
        return (
          <section key={subject} className={card}>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="font-medium">{subject}</h3>
              <span className="text-sm text-muted-foreground">{answered ? `${Math.round((correct / answered) * 100)}% of ${answered}` : "no answers yet"}</span>
            </div>
            {/* Phones: one small card per topic, so nothing hides off the side */}
            <ul className="divide-y divide-border sm:hidden">
              {list.map((r) => {
                const trend = r.recentPct != null && r.pct != null && r.recentN >= 5 ? r.recentPct - r.pct : 0;
                return (
                  <li key={r.key} className="py-2">
                    <div className="flex items-baseline justify-between gap-2 text-sm"><span>{r.title}</span><span className="tabular-nums">{r.pct == null ? "" : `${r.pct}%`}</span></div>
                    {r.pct == null ? <p className="text-xs text-muted-foreground">{r.strand} · not tried yet</p> : (
                      <>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-border" role="img" aria-label={`${r.pct}% correct`}>
                          <div className={`h-full rounded-full ${r.rag === "green" ? "bg-emerald-500" : r.rag === "amber" ? "bg-amber-500" : r.rag === "red" ? "bg-red-500" : "bg-slate-400"}`} style={{ width: `${r.pct}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[r.recentPct != null && `${r.recentPct}% last 10${trend >= 10 ? " ↑" : trend <= -10 ? " ↓" : ""}`, r.secs != null && `${r.secs}s each`, r.games && `${r.games} in games`, r.work && `${r.work} in work`].filter(Boolean).join(" · ")}
                        </p>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground">
                  <th className="py-1 pr-2 font-normal">Topic</th><th className="py-1 pr-2 font-normal">Accuracy</th><th className="py-1 pr-2 text-right font-normal">Last 10</th>
                  <th className="py-1 pr-2 text-right font-normal">Avg time</th><th className="py-1 pr-2 text-right font-normal">Games</th><th className="py-1 text-right font-normal">Work</th>
                </tr></thead>
                <tbody>
                  {list.map((r) => {
                    const trend = r.recentPct != null && r.pct != null && r.recentN >= 5 ? r.recentPct - r.pct : 0;
                    return (
                      <tr key={r.key} className="border-t border-border">
                        <td className="py-2 pr-2"><span className="block">{r.title}</span><span className="text-xs text-muted-foreground">{r.strand}</span></td>
                        <td className="w-[38%] py-2 pr-2">
                          {r.pct == null ? <span className="text-xs text-muted-foreground">not tried yet</span> : (
                            <div className="flex items-center gap-2">
                              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-border" role="img" aria-label={`${r.pct}% correct`}>
                                <div className={`h-full rounded-full ${r.rag === "green" ? "bg-emerald-500" : r.rag === "amber" ? "bg-amber-500" : r.rag === "red" ? "bg-red-500" : "bg-slate-400"}`} style={{ width: `${r.pct}%` }} />
                              </div>
                              <span className="w-10 text-right tabular-nums">{r.pct}%</span>
                            </div>
                          )}
                        </td>
                        <td className="py-2 pr-2 text-right tabular-nums">{r.recentPct == null ? "–" : `${r.recentPct}%`}{trend >= 10 ? " ↑" : trend <= -10 ? " ↓" : ""}</td>
                        <td className="py-2 pr-2 text-right tabular-nums">{r.secs == null ? "–" : `${r.secs}s`}</td>
                        <td className="py-2 pr-2 text-right tabular-nums">{r.games || "–"}</td>
                        <td className="py-2 text-right tabular-nums">{r.work || "–"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {untried.length > 0 && (
              <details className="mt-2 text-sm">
                <summary className="min-h-[44px] cursor-pointer py-2 text-muted-foreground">{untried.length} {subject.toLowerCase()} topic{untried.length === 1 ? "" : "s"} not tried yet</summary>
                <p className="text-xs text-muted-foreground">{untried.map((r) => r.title).join(" · ")}</p>
              </details>
            )}
          </section>
        );
      })}
      <p className="text-xs text-muted-foreground">Accuracy counts every question he's answered on the topic in games, marked work and live lessons. Green 80%+, amber 50–79%, red under 50%; grey until there are 3 answers. Avg time is per question.</p>
      <ChartsForTutor rows={rows} points={points} name={name} shares={shares} />
    </div>
  );
}

/** A topic tile, coloured by how he's doing on it. */
/** Year 4 blue, 5 green, 6 yellow, 7 orange, 8 red: easier to harder, matching his school years. */
export const YEAR_CLASS: Record<number, string> = {
  3: "bg-slate-100 text-slate-900 border-slate-300",
  4: "bg-sky-100 text-sky-900 border-sky-300", 5: "bg-emerald-100 text-emerald-900 border-emerald-300", 6: "bg-yellow-100 text-yellow-900 border-yellow-300",
  7: "bg-orange-100 text-orange-900 border-orange-300", 8: "bg-red-100 text-red-900 border-red-300",
  9: "bg-purple-100 text-purple-900 border-purple-300",
};
export function YearChips({ years, className = "" }: { years?: number[] | null; className?: string }) {
  if (!years?.length) return null;
  return (
    <span className={`flex flex-wrap gap-1 ${className}`} aria-label={`Year ${years.join(" and ")}`}>
      {[...years].sort((a, b) => a - b).map((y) => <span key={y} className={`rounded border px-1 text-[10px] font-semibold leading-4 ${YEAR_CLASS[y] ?? "bg-card"}`}>Y{y}</span>)}
    </span>
  );
}

/** Label for a version that matches the ISEB Common Pre-Test (content up to Year 5, its question styles). */
export const ISEB_CLASS = "bg-indigo-100 text-indigo-900 border-indigo-300";
export function IsebChip({ className = "" }: { className?: string }) {
  return <span title="ISEB Pre-Test style and level" className={`rounded border px-1 text-[10px] font-semibold leading-4 ${ISEB_CLASS} ${className}`}>ISEB</span>;
}

/** The year each version of a question is pitched at, and whether it's ISEB Pre-Test style: "Steps Y4 · Core Y5 ISEB · Challenge Y6". */
export function VersionYears({ core, steps, challenge, iseb = {}, className = "" }: {
  core?: number | null; steps?: number | null; challenge?: number | null; iseb?: { core?: boolean; steps?: boolean; challenge?: boolean }; className?: string;
}) {
  const parts = ([["Steps", steps, iseb.steps], ["Core", core, iseb.core], ["Challenge", challenge, iseb.challenge]] as const).filter(([, y]) => y != null) as [string, number, boolean | undefined][];
  if (!parts.length) return null;
  return (
    <span className={`flex flex-wrap gap-1 ${className}`}>
      {parts.map(([name, y, i]) => (
        <span key={name} className="inline-flex gap-0.5">
          <span className={`rounded border px-1 text-[10px] font-semibold leading-4 ${YEAR_CLASS[y] ?? "bg-card"}`}>{name} Y{y}</span>
          {i && <IsebChip />}
        </span>
      ))}
    </span>
  );
}

export function TopicTile({ title, strand, pct, answered, rag, selected, order, onClick, small, quietUntried, years }: {
  title: string; strand?: string; pct: number | null; answered: number; rag: "green" | "amber" | "red" | "none"; years?: number[] | null;
  selected?: boolean; order?: number; onClick?: () => void; small?: boolean;
  /** Don't add "not tried" to the subtitle (when the subtitle already says where he is). */
  quietUntried?: boolean;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} aria-pressed={onClick ? !!selected : undefined}
      className={`relative rounded-md border text-left ${RAG_CLASS[rag]} ${small ? "px-2 py-1 text-xs" : "min-h-[72px] p-3 text-sm"} ${selected ? "ring-2 ring-primary" : ""} ${onClick ? "hover:ring-2 hover:ring-ring/40" : ""}`}>
      {order != null && <span className="absolute right-1 top-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{order}</span>}
      <span className="block font-medium leading-tight">{title}</span>
      {!small && <YearChips years={years} className="mt-1" />}
      {!small && <span className="mt-1 block text-xs opacity-75">{[strand, pct == null ? (quietUntried ? null : "not tried") : `${pct}% of ${answered}`].filter(Boolean).join(" · ")}</span>}
    </Tag>
  );
}
