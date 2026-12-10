import { useEffect, useMemo, useState, type FormEvent } from "react";
import { callFunction, supabase } from "./supabase";
import type { Assignment, AssignmentKind, Attempt, Lesson, Profile, Skill, SkillStatus, Student } from "./types";
import { Bar, btn, btnGhost, card, ErrorNote, input, label, Loading, Shell } from "./ui";
import { fmtDay, fmtWhen, fromLocalInput, parseQuestions, PHET, phetUrl, STARTER_SKILLS, STATUS_LABEL, STATUS_ORDER, STATUS_VALUE, toLocalInput } from "./data";
import { games } from "@/data/games";

type Tab = "lessons" | "progress" | "work" | "profile";
type Full = Student & { profiles: Profile };

export function TutorStudent({ id }: { id: string }) {
  const [tab, setTab] = useState<Tab>("lessons");
  const [student, setStudent] = useState<Full | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [work, setWork] = useState<Assignment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);

  async function load() {
    const [s, l, k, a, t] = await Promise.all([
      supabase.from("students").select("*, profiles(*)").eq("id", id).maybeSingle(),
      supabase.from("lessons").select("*").eq("student_id", id).order("starts_at"),
      supabase.from("skills").select("*").eq("student_id", id).order("subject").order("sort_order"),
      supabase.from("assignments").select("*").eq("student_id", id).order("created_at", { ascending: false }),
      supabase.from("attempts").select("*").eq("student_id", id).order("started_at", { ascending: false }),
    ]);
    setStudent(s.data as Full | null);
    setLessons((l.data as Lesson[] | null) ?? []);
    setSkills((k.data as Skill[] | null) ?? []);
    setWork((a.data as Assignment[] | null) ?? []);
    setAttempts((t.data as Attempt[] | null) ?? []);
  }
  useEffect(() => { void load(); }, [id]);

  if (!student) return <Shell back={{ href: "/tutor", label: "Pupils" }}><Loading /></Shell>;
  const tabs: [Tab, string][] = [["lessons", "Lessons"], ["progress", "Progress"], ["work", "Work set"], ["profile", "Profile"]];
  return (
    <Shell title={student.profiles.display_name} back={{ href: "/tutor", label: "Pupils" }}>
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">{[student.year_group, student.school, student.goal && `aiming for ${student.goal}`, `${student.points} points`].filter(Boolean).join(" · ")}</p>
      <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
            className={`min-h-[44px] whitespace-nowrap px-3 text-sm ${tab === k ? "border-b-2 border-primary font-medium text-primary" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
      {tab === "lessons" && <Lessons student={student} lessons={lessons} skills={skills} reload={load} />}
      {tab === "progress" && <Progress studentId={id} skills={skills} lessons={lessons} reload={load} />}
      {tab === "work" && <Work studentId={id} work={work} attempts={attempts} lessons={lessons} reload={load} />}
      {tab === "profile" && <ProfileTab student={student} reload={load} />}
    </Shell>
  );
}

// ---------------- Lessons (the calendar) ----------------

function Lessons({ student, lessons, reload }: { student: Full; lessons: Lesson[]; skills: Skill[]; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const now = new Date().toISOString();
  const upcoming = lessons.filter((l) => l.ends_at >= now);
  const past = lessons.filter((l) => l.ends_at < now).reverse();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Booking, moving or cancelling a lesson emails {student.notify_email} with an invite and a Google Calendar link. A reminder goes 24 hours before.</p>
      <button type="button" className={btn} onClick={() => setEditing("new")}>+ Book a lesson</button>
      {editing && <LessonForm student={student} lesson={editing === "new" ? null : editing} lessons={lessons} onDone={async () => { setEditing(null); await reload(); }} />}
      <h2 className="pt-2 font-medium">Coming up</h2>
      {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nothing booked.</p>}
      {upcoming.map((l, i) => <LessonRow key={l.id} n={lessons.indexOf(l) + 1} lesson={l} onEdit={() => setEditing(l)} highlight={i === 0} />)}
      {past.length > 0 && <h2 className="pt-2 font-medium">Earlier</h2>}
      {past.map((l) => <LessonRow key={l.id} n={lessons.indexOf(l) + 1} lesson={l} onEdit={() => setEditing(l)} />)}
    </div>
  );
}

function LessonRow({ lesson, n, onEdit, highlight }: { lesson: Lesson; n: number; onEdit: () => void; highlight?: boolean }) {
  return (
    <div className={`${card} ${highlight ? "border-primary" : ""} ${lesson.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{n}. {lesson.title}{lesson.status === "cancelled" ? " (cancelled)" : lesson.status === "done" ? " ✓" : ""}</p>
          <p className="text-sm text-muted-foreground">{fmtWhen(lesson.starts_at)}{lesson.notified_at ? " · email sent" : ""}{lesson.reminded_at ? " · reminder sent" : ""}</p>
        </div>
        <button type="button" className={btnGhost} onClick={onEdit}>Edit</button>
      </div>
      {lesson.focus && <p className="mt-2 text-sm">{lesson.focus}</p>}
      {lesson.homework && <p className="mt-1 text-sm text-muted-foreground">Homework: {lesson.homework}</p>}
    </div>
  );
}

function LessonForm({ student, lesson, lessons, onDone }: { student: Full; lesson: Lesson | null; lessons: Lesson[]; onDone: () => Promise<void> }) {
  const lastMeet = [...lessons].reverse().find((l) => l.meet_url)?.meet_url ?? "";
  const [f, setF] = useState({
    title: lesson?.title ?? `Lesson ${lessons.length + 1}`,
    starts: lesson ? toLocalInput(lesson.starts_at) : "",
    minutes: lesson ? String(Math.round((+new Date(lesson.ends_at) - +new Date(lesson.starts_at)) / 60000)) : "60",
    focus: lesson?.focus ?? "", plan: lesson?.plan ?? "", homework: lesson?.homework ?? "",
    meet_url: lesson?.meet_url ?? lastMeet, location: lesson?.location ?? "", status: lesson?.status ?? "scheduled",
  });
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (lesson) supabase.from("lesson_notes").select("notes").eq("lesson_id", lesson.id).maybeSingle().then(({ data }) => setNotes(data?.notes ?? ""));
  }, [lesson]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.starts) { setError("Pick a date and time."); return; }
    setBusy(true); setError(null);
    const starts_at = fromLocalInput(f.starts);
    const ends_at = new Date(+new Date(starts_at) + Number(f.minutes || 60) * 60000).toISOString();
    const row = { student_id: student.id, title: f.title.trim(), starts_at, ends_at, focus: f.focus || null, plan: f.plan || null, homework: f.homework || null, meet_url: f.meet_url || null, location: f.location || null, status: f.status as Lesson["status"] };
    const timeMoved = lesson && (lesson.starts_at !== starts_at || lesson.ends_at !== ends_at);
    const res = lesson
      ? await supabase.from("lessons").update(row).eq("id", lesson.id).select().single()
      : await supabase.from("lessons").insert(row).select().single();
    if (res.error) { setBusy(false); setError(res.error.message); return; }
    const saved = res.data as Lesson;
    if (notes || lesson) await supabase.from("lesson_notes").upsert({ lesson_id: saved.id, notes });
    let kind: "scheduled" | "updated" | "cancelled" | null = null;
    if (!lesson) kind = "scheduled";
    else if (f.status === "cancelled" && lesson.status !== "cancelled") kind = "cancelled";
    else if (timeMoved && f.status === "scheduled") kind = "updated";
    if (email && kind && f.status !== "done") {
      const r = await callFunction("lesson-notify", { lesson_id: saved.id, kind });
      if (r.error) { setBusy(false); setError(`Saved, but the email didn't send: ${r.error}`); return; }
    }
    setBusy(false);
    await onDone();
  }

  async function remove() {
    if (!lesson || !window.confirm("Delete this lesson for good? Cancelling keeps a record.")) return;
    await supabase.from("lessons").delete().eq("id", lesson.id);
    await onDone();
  }

  return (
    <form onSubmit={submit} className={`${card} grid gap-3 sm:grid-cols-2`}>
      <label className={`${label} sm:col-span-2`}>Title<input className={input} value={f.title} onChange={set("title")} required /></label>
      <label className={label}>Starts (UK time)<input className={input} type="datetime-local" value={f.starts} onChange={set("starts")} required /></label>
      <label className={label}>Length (minutes)<input className={input} inputMode="numeric" value={f.minutes} onChange={set("minutes")} /></label>
      <label className={`${label} sm:col-span-2`}>Focus (goes in the email)<input className={input} value={f.focus} onChange={set("focus")} placeholder="e.g. forces and motion through swimming" /></label>
      <label className={label}>Google Meet or video link<input className={input} value={f.meet_url} onChange={set("meet_url")} placeholder="https://meet.google.com/…" /></label>
      <label className={label}>Or a place<input className={input} value={f.location} onChange={set("location")} /></label>
      <label className={`${label} sm:col-span-2`}>Plan (the pupil sees this)<textarea className={`${input} py-2`} rows={4} value={f.plan} onChange={set("plan")} /></label>
      <label className={`${label} sm:col-span-2`}>Homework (the pupil sees this)<input className={input} value={f.homework} onChange={set("homework")} /></label>
      <label className={`${label} sm:col-span-2`}>Private notes (only you)<textarea className={`${input} py-2`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {lesson && (
        <label className={label}>Status<select className={input} value={f.status} onChange={set("status")}>
          <option value="scheduled">Booked</option><option value="done">Done</option><option value="cancelled">Cancelled</option>
        </select></label>
      )}
      <label className="flex min-h-[44px] items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-5 w-5" checked={email} onChange={(e) => setEmail(e.target.checked)} />Email {student.notify_email} if it's new, moved or cancelled</label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className={btn} disabled={busy}>{busy ? "Saving…" : lesson ? "Save lesson" : "Book lesson"}</button>
        <button type="button" className={btnGhost} onClick={() => void onDone()}>Close</button>
        {lesson && <button type="button" className={`${btnGhost} text-red-700`} onClick={remove}>Delete</button>}
      </div>
      <ErrorNote text={error} />
    </form>
  );
}

// ---------------- Progress (ticking off skills) ----------------

function Progress({ studentId, skills, lessons, reload }: { studentId: string; skills: Skill[]; lessons: Lesson[]; reload: () => Promise<void> }) {
  const [f, setF] = useState({ subject: "Maths", strand: "", title: "" });
  const subjects = useMemo(() => [...new Set(skills.map((s) => s.subject))], [skills]);

  async function setStatus(s: Skill, status: SkillStatus) {
    const lastLesson = [...lessons].reverse().find((l) => l.starts_at <= new Date().toISOString());
    await supabase.from("skills").update({ status, lesson_id: status === "not_started" ? null : (s.lesson_id ?? lastLesson?.id ?? null) }).eq("id", s.id);
    await reload();
  }
  async function add(e: FormEvent) {
    e.preventDefault();
    if (!f.title.trim()) return;
    await supabase.from("skills").insert({ student_id: studentId, subject: f.subject.trim(), strand: f.strand.trim() || "General", title: f.title.trim(), sort_order: skills.length + 1 });
    setF({ ...f, title: "" });
    await reload();
  }
  async function starter() {
    await supabase.from("skills").insert(STARTER_SKILLS.map((s, i) => ({ ...s, student_id: studentId, sort_order: i + 1 })));
    await reload();
  }
  async function remove(s: Skill) {
    if (!window.confirm(`Remove "${s.title}"?`)) return;
    await supabase.from("skills").delete().eq("id", s.id);
    await reload();
  }

  return (
    <div className="space-y-4">
      {skills.length === 0 && (
        <div className={card}>
          <p className="text-sm">No skills yet. Start from the 11+ / pre-test map (maths, reasoning, science, interview), then edit it.</p>
          <button type="button" className={`${btn} mt-3`} onClick={starter}>Add the starter map</button>
        </div>
      )}
      {subjects.map((sub) => {
        const list = skills.filter((s) => s.subject === sub);
        const score = list.reduce((a, s) => a + STATUS_VALUE[s.status], 0);
        return (
          <section key={sub} className={card}>
            <Bar label={sub} value={score} max={list.length * 3} />
            <ul className="mt-3 divide-y divide-border">
              {list.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0 text-sm"><span className="block">{s.title}</span><span className="text-xs text-muted-foreground">{s.strand}{s.self_rating ? ` · self-rated ${"★".repeat(s.self_rating)}` : ""}</span></span>
                  <span className="flex items-center gap-1">
                    <select aria-label={`Status of ${s.title}`} className="min-h-[44px] rounded-md border border-input bg-card px-2 text-sm" value={s.status} onChange={(e) => void setStatus(s, e.target.value as SkillStatus)}>
                      {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                    </select>
                    <button type="button" aria-label={`Remove ${s.title}`} className="min-h-[44px] px-2 text-muted-foreground" onClick={() => void remove(s)}>×</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <form onSubmit={add} className={`${card} grid gap-3 sm:grid-cols-3`}>
        <label className={label}>Subject<input className={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} list="subjects" /></label>
        <label className={label}>Strand<input className={input} value={f.strand} onChange={(e) => setF({ ...f, strand: e.target.value })} placeholder="e.g. Fractions" /></label>
        <label className={label}>Skill<input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <datalist id="subjects">{[...new Set(["Maths", "Science", "Reasoning", "Interview", "English", ...subjects])].map((s) => <option key={s} value={s} />)}</datalist>
        <button className={`${btn} sm:col-span-3`}>Add skill</button>
      </form>
    </div>
  );
}

// ---------------- Work set (assignments, tests, sims, games) ----------------

const KIND_LABEL: Record<AssignmentKind, string> = { timed_test: "Timed test", practice: "Practice questions", simulation: "PhET simulation", game: "Game", link: "Link", reading: "Reading" };

function Work({ studentId, work, attempts, lessons, reload }: { studentId: string; work: Assignment[]; attempts: Attempt[]; lessons: Lesson[]; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <button type="button" className={btn} onClick={() => setOpen(!open)}>{open ? "Close" : "+ Set work"}</button>
      {open && <NewWork studentId={studentId} lessons={lessons} onDone={async () => { setOpen(false); await reload(); }} />}
      {work.length === 0 && <p className="text-sm text-muted-foreground">Nothing set yet.</p>}
      {work.map((w) => {
        const done = attempts.filter((a) => a.assignment_id === w.id && a.finished_at);
        const best = done.reduce<Attempt | null>((b, a) => (b && (b.score ?? 0) >= (a.score ?? 0) ? b : a), null);
        return (
          <div key={w.id} className={card}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{w.title}</p>
                <p className="text-sm text-muted-foreground">{[KIND_LABEL[w.kind], w.subject, w.time_limit_seconds && `${Math.round(w.time_limit_seconds / 60)} min`, w.questions.length ? `${w.questions.length} questions` : null, w.due_at && `due ${fmtDay(w.due_at)}`].filter(Boolean).join(" · ")}</p>
              </div>
              <span className={`rounded-full px-2 py-1 text-xs ${w.status === "done" ? "bg-primary text-primary-foreground" : "bg-border"}`}>{w.status === "done" ? "Done" : w.status === "in_progress" ? "Started" : "Set"}</span>
            </div>
            {best && best.max_score != null && <p className="mt-2 text-sm">Score {best.score}/{best.max_score}{best.seconds_taken != null ? ` in ${Math.floor(best.seconds_taken / 60)}m ${best.seconds_taken % 60}s` : ""}</p>}
            {best?.marked && (
              <details className="mt-1 text-sm">
                <summary className="min-h-[44px] cursor-pointer py-2 text-primary">See answers</summary>
                <ol className="list-decimal space-y-1 pl-5">
                  {w.questions.map((q) => {
                    const m = best.marked?.[q.id];
                    return <li key={q.id}>{q.prompt.split("\n")[0]} <span className="text-muted-foreground">: {best.answers[q.id] || "(blank)"}</span> {m?.correct === true ? "✓" : m?.correct === false ? `✗ (${m.answer})` : "(you mark)"}</li>;
                  })}
                </ol>
              </details>
            )}
            <div className="mt-2 flex gap-2">
              {w.status === "done" && <button type="button" className={btnGhost} onClick={async () => { await supabase.from("assignments").update({ status: "set", completed_at: null }).eq("id", w.id); await reload(); }}>Set again</button>}
              <button type="button" className={`${btnGhost} text-red-700`} onClick={async () => { if (window.confirm("Delete this work and its results?")) { await supabase.from("assignments").delete().eq("id", w.id); await reload(); } }}>Delete</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NewWork({ studentId, lessons, onDone }: { studentId: string; lessons: Lesson[]; onDone: () => Promise<void> }) {
  const [kind, setKind] = useState<AssignmentKind>("timed_test");
  const [f, setF] = useState({ title: "", subject: "Maths", instructions: "", url: "", minutes: "10", due: "", source: "", lesson_id: "", points: "10", sim: PHET[0].slug, game: games[0]?.slug ?? "" });
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const parsed = useMemo(() => parseQuestions(text), [text]);
  const asks = kind === "timed_test" || kind === "practice";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (asks && parsed.questions.length === 0) { setError("Paste at least one question (Q: … then A: …)."); return; }
    if (asks && parsed.errors.length) { setError(parsed.errors[0]); return; }
    const sim = PHET.find((s) => s.slug === f.sim);
    const game = games.find((g) => g.slug === f.game);
    const url = kind === "simulation" ? phetUrl(f.sim) : kind === "game" ? (game?.url ?? f.url) : f.url || null;
    const title = f.title.trim() || (kind === "simulation" ? sim?.title : kind === "game" ? game?.title : "") || KIND_LABEL[kind];
    const { data, error: err } = await supabase.from("assignments").insert({
      student_id: studentId, kind, title, subject: f.subject || null, instructions: f.instructions || null, url,
      time_limit_seconds: kind === "timed_test" ? Math.max(1, Number(f.minutes || 10)) * 60 : null,
      questions: asks ? parsed.questions : [], source: f.source || (kind === "simulation" ? "PhET Interactive Simulations, University of Colorado Boulder (CC BY 4.0)" : null),
      due_at: f.due ? fromLocalInput(`${f.due}T18:00`) : null, lesson_id: f.lesson_id || null, points: Number(f.points || 10),
    }).select("id").single();
    if (err) { setError(err.message); return; }
    if (asks) {
      const { error: kErr } = await supabase.from("assignment_keys").insert({ assignment_id: data.id, answers: parsed.answers });
      if (kErr) { setError(kErr.message); return; }
    }
    await onDone();
  }

  return (
    <form onSubmit={submit} className={`${card} grid gap-3 sm:grid-cols-2`}>
      <label className={label}>Type<select className={input} value={kind} onChange={(e) => setKind(e.target.value as AssignmentKind)}>
        {(Object.keys(KIND_LABEL) as AssignmentKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
      </select></label>
      <label className={label}>Subject<input className={input} value={f.subject} onChange={set("subject")} /></label>
      <label className={`${label} sm:col-span-2`}>Title<input className={input} value={f.title} onChange={set("title")} placeholder={kind === "timed_test" ? "e.g. 10-minute fractions sprint" : "Optional"} /></label>
      {kind === "simulation" && (
        <label className={`${label} sm:col-span-2`}>Simulation<select className={input} value={f.sim} onChange={set("sim")}>
          {PHET.map((s) => <option key={s.slug} value={s.slug}>{s.title} ({s.subject})</option>)}
        </select></label>
      )}
      {kind === "game" && (
        games.length ? (
          <label className={`${label} sm:col-span-2`}>Game<select className={input} value={f.game} onChange={set("game")}>
            {games.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
          </select></label>
        ) : <label className={`${label} sm:col-span-2`}>Game link<input className={input} value={f.url} onChange={set("url")} placeholder="/games/… or https://…" /></label>
      )}
      {(kind === "link" || kind === "reading") && <label className={`${label} sm:col-span-2`}>Link<input className={input} value={f.url} onChange={set("url")} placeholder="https://…" /></label>}
      {kind === "timed_test" && <label className={label}>Time limit (minutes)<input className={input} inputMode="numeric" value={f.minutes} onChange={set("minutes")} /></label>}
      <label className={label}>Due<input className={input} type="date" value={f.due} onChange={set("due")} /></label>
      <label className={label}>From lesson<select className={input} value={f.lesson_id} onChange={set("lesson_id")}>
        <option value="">None</option>{lessons.map((l, i) => <option key={l.id} value={l.id}>{i + 1}. {l.title}</option>)}
      </select></label>
      <label className={label}>Points for finishing<input className={input} inputMode="numeric" value={f.points} onChange={set("points")} /></label>
      <label className={`${label} sm:col-span-2`}>Instructions for the pupil<textarea className={`${input} py-2`} rows={2} value={f.instructions} onChange={set("instructions")} /></label>
      {asks && (
        <>
          <label className={`${label} sm:col-span-2`}>Questions (paste from anywhere)
            <textarea className={`${input} py-2 font-mono text-sm`} rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Q: What is 3/4 of 48?\nA: 36\nQ: Which number is prime? | 21 | 23 | 27\nA: 23\nM: 2"} />
          </label>
          <p className="text-sm text-muted-foreground sm:col-span-2">{parsed.questions.length} question{parsed.questions.length === 1 ? "" : "s"} read{parsed.errors.length ? `, ${parsed.errors.length} problem${parsed.errors.length === 1 ? "" : "s"}: ${parsed.errors[0]}` : ""}. Options after | make multiple choice; leave out A: to mark it yourself. Answers stay hidden from the pupil.</p>
          <label className={`${label} sm:col-span-2`}>Source (credit where questions came from)<input className={input} value={f.source} onChange={set("source")} placeholder="e.g. written by William in the style of ISEB" /></label>
        </>
      )}
      <button className={`${btn} sm:col-span-2`}>Set it</button>
      <ErrorNote text={error} />
    </form>
  );
}

// ---------------- Profile ----------------

function ProfileTab({ student, reload }: { student: Full; reload: () => Promise<void> }) {
  const [f, setF] = useState({
    display_name: student.profiles.display_name, year_group: student.year_group ?? "", school: student.school ?? "", goal: student.goal ?? "",
    interests: student.interests.join(", "), profile_notes: student.profile_notes ?? "", parent_name: student.parent_name ?? "",
    parent_email: student.parent_email ?? "", notify_email: student.notify_email,
  });
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null); setMsg(null);
    const [a, b] = await Promise.all([
      supabase.from("profiles").update({ display_name: f.display_name }).eq("id", student.id),
      supabase.from("students").update({
        year_group: f.year_group || null, school: f.school || null, goal: f.goal || null, profile_notes: f.profile_notes || null,
        interests: f.interests.split(",").map((x) => x.trim()).filter(Boolean), parent_name: f.parent_name || null,
        parent_email: f.parent_email || null, notify_email: f.notify_email.trim(),
      }).eq("id", student.id),
    ]);
    if (a.error || b.error) { setError((a.error ?? b.error)!.message); return; }
    setMsg("Saved.");
    await reload();
  }
  async function resetPassword() {
    setError(null); setMsg(null);
    const r = await callFunction("admin-users", { action: "set_password", user_id: student.id, password: pw });
    if (r.error) { setError(r.error); return; }
    setPw(""); setMsg("Password changed.");
  }

  return (
    <div className="space-y-4">
      <form onSubmit={save} className={`${card} grid gap-3 sm:grid-cols-2`}>
        <label className={label}>Name<input className={input} value={f.display_name} onChange={set("display_name")} /></label>
        <label className={label}>Year group<input className={input} value={f.year_group} onChange={set("year_group")} /></label>
        <label className={label}>School<input className={input} value={f.school} onChange={set("school")} /></label>
        <label className={label}>Aiming for<input className={input} value={f.goal} onChange={set("goal")} /></label>
        <label className={`${label} sm:col-span-2`}>Interests<input className={input} value={f.interests} onChange={set("interests")} /></label>
        <label className={`${label} sm:col-span-2`}>Profile (what they love, how they learn, what to work on)<textarea className={`${input} py-2`} rows={8} value={f.profile_notes} onChange={set("profile_notes")} /></label>
        <label className={label}>Parent's name<input className={input} value={f.parent_name} onChange={set("parent_name")} /></label>
        <label className={label}>Parent's email<input className={input} type="email" value={f.parent_email} onChange={set("parent_email")} /></label>
        <label className={`${label} sm:col-span-2`}>Lesson emails go to<input className={input} type="email" value={f.notify_email} onChange={set("notify_email")} /></label>
        {f.parent_email && f.notify_email !== f.parent_email && (
          <button type="button" className={`${btnGhost} sm:col-span-2`} onClick={() => setF({ ...f, notify_email: f.parent_email })}>Send lesson emails to {f.parent_email} instead</button>
        )}
        <button className={`${btn} sm:col-span-2`}>Save profile</button>
      </form>
      <div className={card}>
        <p className="font-medium">Login</p>
        <p className="text-sm text-muted-foreground">Username: {student.profiles.username}</p>
        <label className={`${label} mt-2`}>New password<input className={input} value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} /></label>
        <button type="button" className={`${btnGhost} mt-2`} onClick={resetPassword} disabled={pw.length < 8}>Change password</button>
      </div>
      {msg && <p className="text-sm text-primary">{msg}</p>}
      <ErrorNote text={error} />
    </div>
  );
}
