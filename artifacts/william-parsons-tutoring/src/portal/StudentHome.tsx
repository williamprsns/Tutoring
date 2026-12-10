import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Attempt, Lesson, Skill, Student } from "./types";
import { Bar, card, Loading, Shell, useAuth } from "./ui";
import { ARCADE, fmtDay, fmtWhen, gameUrl, STATUS_LABEL, STATUS_VALUE } from "./data";
import { Quest } from "./Quest";

type GameRow = { game: string; correct: boolean };

function bestScore(slug: string) {
  try { return Number(localStorage.getItem(`tutor-game-best-${slug}`) || 0); } catch { return 0; }
}

const KIND_ICON: Record<Assignment["kind"], string> = { timed_test: "⏱", practice: "✏️", simulation: "🔬", game: "🎮", link: "🔗", reading: "📖" };

/**
 * ZiChen's dashboard. William can open the same page from his own account with
 * studentId + preview ("View as ZiChen"): everything shows, nothing can be changed.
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

  async function load() {
    if (!profile) return;
    if (preview) supabase.from("profiles").select("display_name").eq("id", profile.id).maybeSingle().then(({ data }) => setPupilName(data?.display_name ?? ""));
    supabase.from("game_answers").select("game, correct").eq("student_id", profile.id).order("created_at", { ascending: false }).limit(2000)
      .then(({ data }) => setPlays((data as GameRow[] | null) ?? []));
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

  const now = new Date().toISOString();
  const next = lessons.find((l) => l.ends_at >= now && l.status === "scheduled");
  const lastDone = [...lessons].reverse().find((l) => l.ends_at < now);
  // Work unlocks when its lesson starts, so he only sees what he's ready for.
  const started = new Set(lessons.filter((l) => l.starts_at <= now).map((l) => l.id));
  const todo = work.filter((w) => w.status !== "done" && (!w.lesson_id || started.has(w.lesson_id)));
  const comingUp = work.filter((w) => w.status !== "done" && w.lesson_id && !started.has(w.lesson_id)).length;
  const subjects = useMemo(() => [...new Set(skills.map((s) => s.subject))], [skills]);

  useEffect(() => {
    if (!next) { setNextTopics([]); return; }
    supabase.from("lesson_topics").select("skill_id, position").eq("lesson_id", next.id).order("position")
      .then(({ data }) => setNextTopics(((data as { skill_id: string }[] | null) ?? []).map((r) => skills.find((s) => s.id === r.skill_id)?.title).filter(Boolean) as string[]));
  }, [next?.id, skills]);

  async function rate(s: Skill, r: number) {
    if (preview) return;
    await supabase.rpc("rate_skill", { p_skill: s.id, p_rating: r });
    setSkills(skills.map((x) => (x.id === s.id ? { ...x, self_rating: r } : x)));
  }

  const taskHref = (w: Assignment) => (preview ? `/tutor/${uid}/teach/${w.id}` : `/task/${w.id}`);
  const shellBack = preview ? { href: `/tutor/${uid}`, label: "Back to tutor view" } : undefined;
  if (!loaded) return <Shell back={shellBack}><Loading /></Shell>;
  return (
    <Shell back={shellBack}>
      {preview && <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">You're seeing {profile?.display_name.split(" ")[0] || "the pupil"}'s dashboard exactly as he does. It's read-only: his star ratings can't be changed from here, and tasks open in your teach view.</p>}
      <h1 className="text-2xl font-semibold">Hi {profile?.display_name.split(" ")[0]}!</h1>
      {uid && <div className="mt-4"><Quest studentId={uid} skills={skills} taskPoints={me?.points ?? 0} /></div>}

      <section className="mt-6">
        <h2 className="mb-2 font-medium">Next lesson</h2>
        {next ? (
          <div className={`${card} border-primary`}>
            <p className="font-medium">{next.title}</p>
            <p className="text-sm text-muted-foreground">{fmtWhen(next.starts_at)}</p>
            {next.focus && <p className="mt-2 text-sm">{next.focus}</p>}
            {nextTopics.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Topics">
                {nextTopics.map((t) => <li key={t} className="rounded-full border border-border bg-background px-3 py-1 text-sm">{t}</li>)}
              </ul>
            )}
            {next.meet_url && <a href={next.meet_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 text-sm font-medium !text-primary-foreground !no-underline">Join the lesson</a>}
          </div>
        ) : <p className={`${card} text-sm text-muted-foreground`}>Nothing booked yet.</p>}
        {lastDone?.homework && <p className="mt-2 text-sm"><span className="font-medium">Before next time:</span> {lastDone.homework}</p>}
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-medium">To do{todo.length ? ` (${todo.length})` : ""}</h2>
        {todo.length === 0 ? <p className={`${card} text-sm text-muted-foreground`}>{comingUp ? "Nothing to do yet. New work unlocks when each lesson starts." : "All done. Nice work!"}</p> : (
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
      </section>

      <section className="mt-6">
        <h2 className="mb-1 font-medium">Practice arcade</h2>
        <p className="mb-2 text-sm text-muted-foreground">60-second games for your breaks. Every answer you give helps William see what to work on next, so play the ones you find hardest too!</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ARCADE.map((g) => {
            const mine = plays.filter((p) => p.game === g.slug);
            const best = bestScore(g.slug);
            return (
              <li key={g.slug}>
                <a href={gameUrl(g.slug)} className={`${card} block h-full !no-underline hover:border-ring`}>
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

      {skills.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-medium">How sure do you feel?</h2>
          <div className="space-y-3">
            {subjects.map((sub) => {
              const list = skills.filter((s) => s.subject === sub);
              return (
                <details key={sub} className={card}>
                  <summary className="cursor-pointer list-none"><Bar label={sub} value={list.reduce((a, s) => a + STATUS_VALUE[s.status], 0)} max={list.length * 3} /></summary>
                  <ul className="mt-3 divide-y divide-border">
                    {list.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <span className="min-w-0">
                          <span aria-hidden className="mr-1">{s.status === "mastered" ? "🏆" : s.status === "secure" ? "✅" : s.status === "learning" ? "🟡" : "⚪"}</span>
                          {s.title}<span className="block text-xs text-muted-foreground">{STATUS_LABEL[s.status]}</span>
                        </span>
                        <span className="flex" role="group" aria-label={`How sure do you feel about ${s.title}?`}>
                          {[1, 2, 3].map((r) => (
                            <button key={r} type="button" disabled={preview} aria-label={`${r} star${r > 1 ? "s" : ""}`} aria-pressed={(s.self_rating ?? 0) >= r}
                              className={`min-h-[44px] min-w-[36px] text-lg ${(s.self_rating ?? 0) >= r ? "text-amber-500" : "text-border"}`} onClick={() => void rate(s, r)}>★</button>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Tap the stars to say how sure you feel. William ticks things off as you master them.</p>
        </section>
      )}

      {attempts.length > 0 && (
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

      <p className="mt-8 text-sm"><Link href="~/resources" className="text-primary underline">Games and resources on the main site</Link></p>
    </Shell>
  );
}
