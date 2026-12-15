import { useEffect, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Attempt, Lesson, Skill, Student } from "./types";
import { card, Loading, Shell, useAuth } from "./ui";
import { ARCADE, fmtDay, fmtWhen, gameUrl } from "./data";
import { GameRow, SimGrid } from "./Play";
import { GameTopics } from "./GameTopics";
import { Quest } from "./Quest";
import { buildRows, useTopicStats } from "./Insights";
import { MyData, useProgress } from "./Charts";
import { HomeworkSection } from "./Homework";

type GameRow = { game: string; correct: boolean };
type RoundRow = { game: string; score: number };

/** William asked (11 Dec) for a simple dashboard: next lesson, live lesson, his work and the games William sends. The rest waits behind this switch. */
const SHOW_EXTRAS = false;

const KIND_ICON: Record<Assignment["kind"], string> = { timed_test: "⏱", practice: "✏️", simulation: "🔬", game: "🎮", link: "🔗", reading: "📖" };

/**
 * ZiChen's dashboard. William opens the same page from his own account with studentId + preview
 * ("View as ZiChen"): it looks and works exactly the same (tasks, games, ratings), but nothing is saved.
 */
export function StudentHome({ studentId, preview = false }: { studentId?: string; preview?: boolean } = {}) {
  const { profile: me0 } = useAuth();
  const [pupilName, setPupilName] = useState<string | null>(null);
  const uid = studentId ?? me0?.id;
  const profile = uid ? { id: uid, display_name: preview ? (pupilName ?? "") : (me0?.display_name ?? "") } : null;
  const [me, setMe] = useState<Student | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [work, setWork] = useState<Assignment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [nextTopics, setNextTopics] = useState<string[]>([]);
  const [plays, setPlays] = useState<GameRow[]>([]);
  const [rounds, setRounds] = useState<RoundRow[]>([]);
  const [showLater, setShowLater] = useState(false);
  const { stats } = useTopicStats(uid ?? "");
  const [liveNow, setLiveNow] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const [sims, setSims] = useState<string[]>([]);
  const [shares, setShares] = useState<string[]>([]);
  /** Finished real lessons, so a past lesson tile can open its page. */
  const [done, setDone] = useState<{ id: string; lesson_id: string | null; assignment_id: string; created_at: string }[]>([]);
  const progress = useProgress(shares.length ? uid : null);

  // A live lesson William has started: show a big "Join" button. (In preview, his practice runs.)
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const check = () => supabase.from("live_sessions").select("id").eq("student_id", uid).eq("status", "live").eq("practice", preview).limit(1)
      .then(({ data }) => { if (alive) setLiveNow(!!(data as unknown[] | null)?.length); });
    void check();
    const t = setInterval(() => { if (!document.hidden) void check(); }, 5000);
    return () => { alive = false; clearInterval(t); };
  }, [uid, preview]);

  async function load() {
    if (!profile) return;
    supabase.from("student_games").select("game").eq("student_id", profile.id).order("pushed_at")
      .then(({ data }) => setSent(((data as { game: string }[] | null) ?? []).map((g) => g.game)));
    supabase.from("student_sims").select("sim").eq("student_id", profile.id).order("pushed_at")
      .then(({ data }) => setSims(((data as { sim: string }[] | null) ?? []).map((r) => r.sim)));
    supabase.from("live_sessions").select("id, lesson_id, assignment_id, created_at").eq("student_id", profile.id).eq("status", "ended").eq("practice", false).is("undone_at", null).order("created_at")
      .then(({ data }) => setDone((data as typeof done | null) ?? []));
    supabase.from("insight_shares").select("tile").eq("student_id", profile.id)
      .then(({ data }) => setShares(((data as { tile: string }[] | null) ?? []).map((r) => r.tile)));
    if (preview) supabase.from("profiles").select("display_name").eq("id", profile.id).maybeSingle().then(({ data }) => setPupilName(data?.display_name ?? ""));
    supabase.from("game_answers").select("game, correct").eq("student_id", profile.id).order("created_at", { ascending: false }).limit(2000)
      .then(({ data }) => setPlays((data as GameRow[] | null) ?? []));
    supabase.from("game_rounds").select("game, score").eq("student_id", profile.id).order("score", { ascending: false }).limit(500)
      .then(({ data }) => setRounds((data as RoundRow[] | null) ?? []));
    const [s, l, k, a, t] = await Promise.all([
      supabase.from("students").select("*").eq("id", profile.id).maybeSingle(),
      supabase.from("lessons").select("*").eq("student_id", profile.id).neq("status", "cancelled").order("starts_at"),
      supabase.from("skills").select("*").eq("student_id", profile.id).order("subject").order("sort_order"),
      supabase.from("assignments").select("*").eq("student_id", profile.id).order("due_at", { nullsFirst: false }),
      supabase.from("attempts").select("*").eq("student_id", profile.id).not("finished_at", "is", null).order("finished_at", { ascending: false }),
    ]);
    setMe(s.data as Student | null);
    setLessons((l.data as Lesson[] | null) ?? []);
    setSkills((k.data as Skill[] | null) ?? []);
    setWork((a.data as Assignment[] | null) ?? []);
    setAttempts((t.data as Attempt[] | null) ?? []);
    setLoaded(true);
  }
  useEffect(() => { void load(); }, [uid]);
  // Keep his dashboard up to date without a reload: anything William changes (lesson name, time, Meet link,
  // topics, new work, games sent) shows within a few seconds, and straight away when he comes back to the tab.
  useEffect(() => {
    if (!uid) return;
    const refresh = () => { if (!document.hidden) void load(); };
    const t = setInterval(refresh, 4000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", refresh); window.removeEventListener("focus", refresh); };
  }, [uid]);

  const now = new Date().toISOString();
  const next = lessons.find((l) => l.ends_at >= now && l.status === "scheduled");
  const lastDone = [...lessons].reverse().find((l) => l.ends_at < now);
  // Work unlocks when its lesson starts, so he only sees what he's ready for.
  const started = new Set(lessons.filter((l) => l.starts_at <= now).map((l) => l.id));
  const todo = work.filter((w) => w.status !== "done" && !w.homework && (!w.lesson_id || started.has(w.lesson_id)));
  const comingUp = work.filter((w) => w.status !== "done" && w.lesson_id && !started.has(w.lesson_id)).length;

  useEffect(() => {
    if (!next) { setNextTopics([]); return; }
    supabase.from("lesson_topics").select("skill_id, position").eq("lesson_id", next.id).order("position")
      .then(({ data }) => setNextTopics(((data as { skill_id: string }[] | null) ?? []).map((r) => skills.find((s) => s.id === r.skill_id)?.title).filter(Boolean) as string[]));
  }, [next?.id, skills]);

  async function rate(s: Skill, r: number) {
    setSkills((list) => list.map((x) => (x.id === s.id ? { ...x, self_rating: r } : x)));
    if (!preview) await supabase.rpc("rate_skill", { p_skill: s.id, p_rating: r });
  }

  // In preview the same pages open under the tutor's /as/ path, so the pupil's own routes aren't needed.
  const home = preview ? `/portal/tutor/${uid}/as` : "/portal";
  const taskHref = (w: Assignment) => (preview ? `/tutor/${uid}/as/task/${w.id}` : `/task/${w.id}`);
  const shellBack = preview ? { href: `/tutor/${uid}`, label: "Back to tutor view" } : undefined;
  const later = work.filter((w) => w.status !== "done" && w.lesson_id && !started.has(w.lesson_id));
  if (!loaded) return <Shell back={shellBack}><Loading /></Shell>;
  return (
    <Shell back={shellBack}>
      {preview && <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">This is {profile?.display_name.split(" ")[0] || "the pupil"}'s dashboard exactly as he sees it, and everything works: tasks, tests, games and ratings. Nothing you do here is saved to his record.</p>}
      <h1 className="text-2xl font-semibold">Hi {profile?.display_name.split(" ")[0]}!</h1>
      {liveNow && (
        <Link href={preview ? `/tutor/${uid}/as/live` : "/live"} className="mt-4 flex min-h-[56px] items-center justify-between gap-3 rounded-md border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-emerald-950 !no-underline hover:bg-emerald-100">
          <span><span className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" aria-hidden /><span className="font-medium">William has started your live lesson</span></span>
          <span className="font-medium">Join →</span>
        </Link>
      )}
      {SHOW_EXTRAS && <div className="mt-4"><Quest part="top" stats={uid ? stats : []} skills={skills} taskPoints={me?.points ?? 0} preview={preview} back={home} /></div>}

      <section className="mt-6">
        <h2 className="mb-2 font-medium">Lessons</h2>
        {(() => {
          const shown = lessons.filter((l) => l.status !== "draft" && l.status !== "cancelled");
          if (!shown.length) return <p className={`${card} text-sm text-muted-foreground`}>Nothing booked yet.</p>;
          const lessonHref = (sid: string) => (preview ? `/tutor/${uid}/as/lesson/${sid}` : `/lesson/${sid}`);
          const previewHref = (lid: string) => (preview ? `/tutor/${uid}/as/preview/${lid}` : `/preview/${lid}`);
          return (
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((l) => {
                const isNext = next?.id === l.id;
                const sess = done.filter((d) => d.lesson_id === l.id || work.some((w) => w.id === d.assignment_id && w.lesson_id === l.id)).at(-1);
                const past = l.ends_at < now || !!sess;
                const when = new Date(l.starts_at).toDateString() === new Date().toDateString() ? `Today at ${new Date(l.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : fmtWhen(l.starts_at);
                if (isNext && !sess) return (
                  <li key={l.id} className="rounded-lg border-2 border-emerald-500 bg-emerald-50 p-4 text-emerald-950 sm:col-span-2 lg:col-span-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Next lesson</p>
                    <p className="font-medium">{l.title}</p>
                    <p className="text-sm">{when}</p>
                    {l.focus && <p className="mt-2 text-sm">{l.focus}</p>}
                    {nextTopics.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics">
                        {nextTopics.map((t) => <li key={t} className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-xs">{t}</li>)}
                      </ul>
                    )}
                    <Link href={previewHref(l.id)} className="mt-3 inline-flex min-h-[44px] items-center rounded-md border border-emerald-600 bg-white px-4 text-sm font-medium !text-emerald-800 !no-underline hover:bg-emerald-100">See what's coming →</Link>
                    {l.mode === "in_person" && l.location && <p className="mt-3 text-sm"><span className="font-medium">Where:</span> {l.location}</p>}
                    {l.mode !== "in_person" && l.meet_url && <a href={l.meet_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-emerald-700 px-4 text-sm font-medium !text-white !no-underline">{/meet\.google\.com/.test(l.meet_url) ? "Join on Google Meet" : "Join the lesson"}</a>}
                  </li>
                );
                if (past && sess) return (
                  <li key={l.id}>
                    <Link href={lessonHref(sess.id)} className="flex h-full min-h-[88px] flex-col rounded-lg border border-border bg-card p-4 !no-underline hover:border-ring">
                      <span className="flex items-center justify-between gap-2"><span className="font-medium text-foreground">{l.title}</span><span className="text-emerald-700" aria-label="done">✓</span></span>
                      <span className="text-sm text-muted-foreground">{fmtWhen(l.starts_at)}</span>
                      <span className="mt-auto pt-2 text-sm text-primary">See every question →</span>
                    </Link>
                  </li>
                );
                if (!past) return (
                  <li key={l.id}>
                    <Link href={previewHref(l.id)} className="flex h-full min-h-[88px] flex-col rounded-lg border border-dashed border-border bg-background p-4 !no-underline hover:border-ring">
                      <span className="font-medium text-foreground">{l.title}</span>
                      <span className="text-sm text-muted-foreground">{when}</span>
                      <span className="mt-auto pt-2 text-sm text-primary">See what's coming →</span>
                    </Link>
                  </li>
                );
                return (
                  <li key={l.id} className="rounded-lg border border-border bg-card p-4 text-muted-foreground">
                    <p className="font-medium">{l.title}</p>
                    <p className="text-sm text-muted-foreground">{when}</p>
                  </li>
                );
              })}
            </ol>
          );
        })()}
        {lastDone?.homework && <p className="mt-2 text-sm"><span className="font-medium">Before next time:</span> {lastDone.homework}</p>}
      </section>

      {shares.length > 0 && <MyData rows={stats ? buildRows(stats, skills) : []} progress={progress} shared={shares} />}

      {uid && <HomeworkSection studentId={uid} lessons={lessons} preview={preview} />}

      {/* To do only appears when there's something to do, so the lesson stays the first thing he sees. */}
      {todo.length > 0 && <section className="mt-6">
        <h2 className="mb-2 font-medium">To do ({todo.length})</h2>
        {(
          <ul className="space-y-2">
            {todo.map((w) => (
              <li key={w.id}>
                <Link href={taskHref(w)} className={`${card} flex min-h-[44px] items-center justify-between gap-3 hover:border-ring`}>
                  <span><span aria-hidden className="mr-2">{KIND_ICON[w.kind]}</span><span className="font-medium">{w.title}</span>
                    <span className="block text-sm text-muted-foreground">{[w.time_limit_seconds && `${Math.round(w.time_limit_seconds / 60)} minutes`, w.questions.length ? `${w.questions.length} questions` : null, w.due_at && `due ${fmtDay(w.due_at)}`].filter(Boolean).join(" · ")}</span></span>
                  <span className="text-sm text-primary">+{w.points}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>}

      {preview && later.length > 0 && (
        <section className="mt-3 rounded-md border border-dashed border-amber-300 p-3">
          <button type="button" className="min-h-[44px] text-sm font-medium text-amber-900" aria-expanded={showLater} onClick={() => setShowLater(!showLater)}>
            {showLater ? "Hide" : "Try"} work that unlocks in later lessons ({later.length}) · only you see this
          </button>
          {showLater && (
            <ul className="mt-2 space-y-2">
              {later.map((w) => (
                <li key={w.id}><Link href={taskHref(w)} className={`${card} flex min-h-[44px] items-center justify-between gap-3 hover:border-ring`}>
                  <span><span aria-hidden className="mr-2">{KIND_ICON[w.kind]}</span>{w.title}</span><span className="text-xs text-muted-foreground">{lessons.find((l) => l.id === w.lesson_id)?.title.split(":")[0]}</span>
                </Link></li>
              ))}
            </ul>
          )}
        </section>
      )}

      <GameRow sent={sent} best={(slug) => rounds.find((x) => x.game === slug)?.score ?? 0} back={home} preview={preview} />
      <SimGrid sent={sims} />

      {SHOW_EXTRAS && <>
      <section className="mt-6">
        <h2 className="mb-2 font-medium">Your worlds</h2>
        <Quest part="worlds" stats={uid ? stats : []} skills={skills} taskPoints={me?.points ?? 0} onRate={(sk, r) => void rate(sk, r)} preview={preview} back={home} />
      </section>

      <section className="mt-6">
        <h2 className="mb-1 font-medium">Practice arcade</h2>
        <p className="mb-2 text-sm text-muted-foreground">60-second games for your breaks. Every answer you give helps William see what to work on next, so play the ones you find hardest too!</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ARCADE.map((g) => {
            const mine = plays.filter((p) => p.game === g.slug);
            const best = rounds.find((x) => x.game === g.slug)?.score ?? 0;
            return (
              <li key={g.slug}>
                <a href={gameUrl(g.slug, { back: home, preview })} className={`${card} block h-full !no-underline hover:border-ring`}>
                  <span className="block text-2xl" aria-hidden>{g.emoji}</span>
                  <span className="block font-medium text-foreground">{g.title}</span>
                  <span className="block text-xs text-muted-foreground">{g.topics}</span>
                  <span className="mt-1 block text-xs text-primary">{[best ? `Best ${best}` : null, mine.length ? `${mine.length} answers, ${Math.round((mine.filter((p) => p.correct).length / mine.length) * 100)}% right` : null].filter(Boolean).join(" · ") || "Not played yet"}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      </>}

      {SHOW_EXTRAS && attempts.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-medium">Recent results</h2>
          <ul className="space-y-2">
            {attempts.slice(0, 8).map((a) => {
              const w = work.find((x) => x.id === a.assignment_id);
              return (
                <li key={a.id} className={`${card} flex items-center justify-between text-sm`}>
                  <span>{w?.title ?? "Test"}<span className="block text-xs text-muted-foreground">{a.finished_at && fmtDay(a.finished_at)}{a.seconds_taken != null ? ` · ${Math.floor(a.seconds_taken / 60)}m ${a.seconds_taken % 60}s` : ""}</span></span>
                  {a.max_score ? <span className="font-medium">{a.score}/{a.max_score}</span> : <span className="text-muted-foreground">Done</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {SHOW_EXTRAS && <p className="mt-8 text-sm"><Link href="~/resources" className="text-primary underline">Games and resources on the main site</Link></p>}
    </Shell>
  );
}
