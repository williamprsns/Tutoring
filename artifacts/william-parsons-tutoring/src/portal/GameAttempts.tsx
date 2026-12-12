import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { topicTitle } from "./data";

type Round = { id: string; game: string; score: number; right_count: number; finished: boolean; answered: number | null; duration_ms: number | null; created_at: string };
type Answer = { id: string; game: string; topic_key: string | null; correct: boolean; ms: number | null; round_id: string | null; created_at: string };
export type Attempt = Round & { answers: Answer[] };

/** Every attempt he's made at each game, with its answers. Older attempts (before answers carried an attempt id)
 *  pick up the answers saved in the three minutes before the attempt was recorded. */
export function useGameAttempts(studentId: string) {
  const [byGame, setByGame] = useState<Record<string, Attempt[]> | null>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([
      supabase.from("game_rounds").select("*").eq("student_id", studentId).order("created_at", { ascending: false }),
      supabase.from("game_answers").select("id, game, topic_key, correct, ms, round_id, created_at").eq("student_id", studentId).order("created_at"),
    ]).then(([r, a]) => {
      if (!alive) return;
      const rounds = (r.data as Round[] | null) ?? [];
      const answers = (a.data as Answer[] | null) ?? [];
      const out: Record<string, Attempt[]> = {};
      for (const rd of rounds) {
        const t = new Date(rd.created_at).getTime();
        const mine = answers.filter((x) => x.round_id ? x.round_id === rd.id
          : x.game === rd.game && new Date(x.created_at).getTime() <= t + 2000 && new Date(x.created_at).getTime() >= t - 180000);
        (out[rd.game] ??= []).push({ ...rd, answered: rd.answered ?? mine.length, answers: mine });
      }
      setByGame(out);
    });
    return () => { alive = false; };
  }, [studentId]);
  return byGame;
}

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const secs = (ms: number | null) => (ms == null ? "–" : `${Math.round(ms / 100) / 10}s`);

/** The "N attempts" button and, opened, a list of each attempt: when, points, accuracy, time, and every answer. */
export function AttemptsList({ attempts }: { attempts: Attempt[] }) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  if (!attempts.length) return <span className="text-xs text-muted-foreground">0 attempts</span>;
  return (
    <div className="w-full">
      <button type="button" className="min-h-[36px] text-sm font-medium text-primary underline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {attempts.length} attempt{attempts.length === 1 ? "" : "s"} · best {Math.max(...attempts.map((a) => a.score))} {open ? "▲" : "▼"}
      </button>
      {open && (
        <ul className="mt-1 space-y-1">
          {attempts.map((a) => {
            const n = a.answered ?? a.answers.length;
            const pct = n ? Math.round((a.right_count / n) * 100) : null;
            const avg = a.answers.length ? a.answers.reduce((s, x) => s + (x.ms ?? 0), 0) / a.answers.length : null;
            return (
              <li key={a.id} className="rounded-md border border-border bg-background p-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="text-muted-foreground">{when(a.created_at)}</span>
                  <span className="font-medium">⭐ {a.score} points</span>
                  <span className={`rounded-full px-2 text-xs ${pct == null ? "bg-muted" : pct >= 80 ? "bg-emerald-100 text-emerald-900" : pct >= 50 ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-900"}`}>{a.right_count}/{n} right{pct == null ? "" : ` · ${pct}%`}</span>
                  <span className="text-xs text-muted-foreground">{avg == null ? "" : `${secs(avg)} a question`}{a.duration_ms ? ` · ${Math.round(a.duration_ms / 1000)}s in all` : ""}</span>
                  {!a.finished && <span className="rounded-full bg-muted px-2 text-xs">left early</span>}
                  {a.answers.length > 0 && (
                    <button type="button" className="ml-auto min-h-[32px] text-xs underline" aria-expanded={detail === a.id} onClick={() => setDetail(detail === a.id ? null : a.id)}>
                      {detail === a.id ? "Hide answers" : "Each answer"}
                    </button>
                  )}
                </div>
                {detail === a.id && (
                  <ol className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                    {a.answers.map((x, i) => (
                      <li key={x.id} className="flex justify-between gap-2 rounded bg-card px-2 py-1">
                        <span>{i + 1}. {x.topic_key ? topicTitle(x.topic_key) : "Question"}</span>
                        <span className={x.correct ? "text-emerald-800" : "text-red-800"}>{x.correct ? "✓" : "✗"} {secs(x.ms)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
