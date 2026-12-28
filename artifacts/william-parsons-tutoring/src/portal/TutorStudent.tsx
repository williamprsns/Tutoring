import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useSearch } from "wouter";

/** Meet links open as the host account (the calendar's owner), not whichever Google account the browser picks first. */
const HOST_ACCOUNT = "studio@williamparsons.me";
const hostMeetUrl = (url: string) => (/meet\.google\.com/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}authuser=${encodeURIComponent(HOST_ACCOUNT)}` : url);
import { callFunction, supabase } from "./supabase";
import { HomeworkSetter } from "./Homework";
import type { Assignment, AssignmentKind, Attempt, Lesson, LessonTopic, Profile, Skill, SkillStatus, Student, TopicStat, VisualRow } from "./types";
import { loadBank, pointsForSet, toAssignment, type BankQuestion } from "./bank";
import { BankBrowser } from "./QuestionBank";
import { Maths } from "./Maths";
import { Visual } from "./Visual";
import { Bar, btn, btnGhost, card, ErrorNote, input, label, Loading, Shell } from "./ui";
import { AUTO_RULE, autoStatus, bySubject, fmtDay, fmtWhen, fromLocalInput, PHET, phetUrl, ragOf, STATUS_LABEL, STATUS_ORDER, STATUS_VALUE, SUBJECTS_BY_STAGE, toLocalInput, TOPIC_YEARS, TOPICS, topicByKey } from "./data";
import { Insights, TopicTile, useTopicStats, YEAR_CLASS } from "./Insights";
import { games } from "@/data/games";
import { ARCADE, gameUrl } from "./data";
import { AttemptsList, useGameAttempts } from "./GameAttempts";
import { totalPoints, useProgress } from "./Charts";
import { GameTopics } from "./GameTopics";

type Tab = "plan" | "insights" | "topics" | "work" | "profile";
type StatMap = Map<string, TopicStat>;

/** Accuracy and colour of a topic tile from the stats. */
function tileStats(s: Skill, stats: StatMap) {
  const st = s.topic_key ? stats.get(s.topic_key) : undefined;
  const answered = st?.answered ?? 0, correct = st?.correct ?? 0;
  return { pct: answered ? Math.round((correct / answered) * 100) : null, answered, rag: ragOf(correct, answered) };
}
type Full = Student & { profiles: Profile };

export function TutorStudent({ id }: { id: string }) {
  // The tab lives in the address (?tab=work), so Back from a lesson summary returns to the tab you were on.
  const search = useSearch();
  const [, navigate] = useLocation();
  const fromUrl = new URLSearchParams(search).get("tab") as Tab | null;
  const tab: Tab = fromUrl && ["plan", "insights", "topics", "work", "profile"].includes(fromUrl) ? fromUrl : "plan";
  const setTab = (t: Tab) => navigate(t === "plan" ? `/tutor/${id}` : `/tutor/${id}?tab=${t}`, { replace: true });
  const [student, setStudent] = useState<Full | null>(null);
  const progress = useProgress(id);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [work, setWork] = useState<Assignment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [topics, setTopics] = useState<LessonTopic[]>([]);
  const { stats: statList, reload: reloadStats } = useTopicStats(id);
  const stats: StatMap = useMemo(() => new Map((statList ?? []).map((x) => [x.topic_key, x])), [statList]);

  // Tiles that follow his answers move by themselves: bring any that are out of date into line (William's manual ones stay).
  const syncing = useRef(false);
  useEffect(() => {
    if (!statList || !skills.length || syncing.current) return;
    const stale = skills.filter((s) => !s.status_manual && s.topic_key && autoStatus(stats.get(s.topic_key)) !== s.status);
    if (!stale.length) return;
    syncing.current = true;
    void Promise.all(stale.map((s) => supabase.from("skills").update({ status: autoStatus(stats.get(s.topic_key!)) }).eq("id", s.id).eq("status_manual", false)))
      .then(() => { setSkills((list) => list.map((s) => (!s.status_manual && s.topic_key ? { ...s, status: autoStatus(stats.get(s.topic_key)) } : s))); syncing.current = false; });
  }, [statList, skills, stats]);

  async function load() {
    const [s, l, k, a, t, lt] = await Promise.all([
      supabase.from("students").select("*, profiles(*)").eq("id", id).maybeSingle(),
      supabase.from("lessons").select("*").eq("student_id", id).order("starts_at"),
      supabase.from("skills").select("*").eq("student_id", id).order("subject").order("sort_order"),
      supabase.from("assignments").select("*").eq("student_id", id).order("created_at", { ascending: false }),
      supabase.from("attempts").select("*").eq("student_id", id).order("started_at", { ascending: false }),
      supabase.from("lesson_topics").select("lesson_id, skill_id, position, lessons!inner(student_id)").eq("lessons.student_id", id).order("position"),
    ]);
    setTopics(((lt.data as unknown as LessonTopic[] | null) ?? []).map(({ lesson_id, skill_id, position }) => ({ lesson_id, skill_id, position })));
    void reloadStats();
    setStudent(s.data as Full | null);
    setLessons((l.data as Lesson[] | null) ?? []);
    setSkills((k.data as Skill[] | null) ?? []);
    setWork((a.data as Assignment[] | null) ?? []);
    setAttempts((t.data as Attempt[] | null) ?? []);
  }
  useEffect(() => { void load(); }, [id]);
  // The header line (year, school, aims, points) follows his profile and his points as they change.
  const reloadStudent = async () => {
    const { data } = await supabase.from("students").select("*, profiles(*)").eq("id", id).maybeSingle();
    if (data) setStudent(data as Full);
  };
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) void reloadStudent(); }, 15000);
    return () => clearInterval(t);
  }, [id]);

  if (!student) return <Shell back={{ href: "/tutor", label: "Pupils" }}><Loading /></Shell>;
  const shownPoints = progress ? totalPoints(progress) : student.points;
  const tabs: [Tab, string][] = [["plan", "Plan"], ["insights", "Insights"], ["topics", "Topics"], ["work", "Work"], ["profile", "Profile"]];
  return (
    <Shell title={student.profiles.display_name} back={{ href: "/tutor", label: "Pupils" }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">{[student.year_group, student.school, (student.goals?.length ? student.goals.join(", ") : student.goal) && `aiming for ${student.goals?.length ? student.goals.join(", ") : student.goal}`, `${shownPoints} point${shownPoints === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</p>
        <Link href={`/tutor/${id}/as`} className={btnGhost}>View as {student.profiles.display_name.split(" ")[0]}</Link>
      </div>
      <div role="tablist" className="mb-4 grid grid-cols-5 border-b border-border sm:flex sm:gap-1">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
            className={`min-h-[44px] whitespace-nowrap px-1 text-sm sm:px-3 ${tab === k ? "border-b-2 border-primary font-medium text-primary" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
      {tab === "plan" && <Lessons student={student} lessons={lessons} skills={skills} topics={topics} work={work} stats={stats} reload={load} />}
      {tab === "insights" && <Insights studentId={id} skills={skills} points={student.points} name={student.profiles.display_name.split(" ")[0]} />}
      {tab === "topics" && <Topics studentId={id} skills={skills} lessons={lessons} topics={topics} stats={stats} reload={load} />}
      {tab === "work" && <><LiveLessons studentId={id} />
        <HomeworkSetter studentId={id} lessons={lessons} renderPackForm={(lid, done) => <NewWork student={student} lessons={lessons} homeworkFor={lid} onDone={async () => { await done(); await load(); }} />} />
        <SetWork student={student} lessons={lessons} reload={load} /><SentGames studentId={id} /><SentSims studentId={id} /><VisualsLibrary /></>}
      {tab === "profile" && <ProfileTab student={student} reload={reloadStudent} />}
    </Shell>
  );
}

// ---------------- Lessons (the calendar) ----------------

type PlanProps = { student: Full; lessons: Lesson[]; skills: Skill[]; topics: LessonTopic[]; work: Assignment[]; stats: StatMap; reload: () => Promise<void> };

function Lessons({ student, lessons, skills, topics, work, stats, reload }: PlanProps) {
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const now = new Date().toISOString();
  const drafts = lessons.filter((l) => l.status === "draft");
  const upcoming = lessons.filter((l) => l.ends_at >= now && l.status !== "draft");
  const past = lessons.filter((l) => l.ends_at < now && l.status !== "draft").reverse();
  const done = async () => { setEditing(null); await reload(); };
  const row = (l: Lesson, i: number, open: boolean) => editing !== "new" && editing?.id === l.id
    ? <LessonForm key={l.id} student={student} lesson={l} lessons={lessons} onDone={done} />
    : <LessonRow key={l.id} n={lessons.indexOf(l) + 1} lesson={l} onEdit={() => setEditing(l)} highlight={i === 0 && open} folded={!open}
        onUnfold={() => setShowAll(true)} notifyEmail={student.notify_email} skills={skills} topics={topics} work={work} stats={stats} reload={reload} />;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Draft a lesson first: topics, questions, private notes and practice runs, all hidden from {student.profiles.display_name.split(" ")[0]}. Press Book when it's ready; booking, moving or cancelling emails {student.notify_email}, and a reminder goes 24 hours before.</p>
      <button type="button" className={btn} onClick={() => setEditing("new")}>+ Draft a lesson</button>
      {editing === "new" && <LessonForm student={student} lesson={null} lessons={lessons} onDone={done} />}
      {drafts.length > 0 && <h2 className="pt-2 font-medium">Drafts <span className="text-sm font-normal text-muted-foreground">· only you can see these</span></h2>}
      {drafts.map((l) => row(l, 1, true))}
      <h2 className="pt-2 font-medium">Coming up</h2>
      {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nothing booked.</p>}
      {/* The next two lessons open; the rest folded to one line each until you need them */}
      {upcoming.map((l, i) => row(l, i, showAll || i < 2))}
      {upcoming.length > 2 && (
        <button type="button" className={btnGhost} onClick={() => setShowAll(!showAll)}>{showAll ? "Fold later lessons" : `Open all ${upcoming.length} lessons`}</button>
      )}
      {past.length > 0 && (
        <button type="button" className="block min-h-[44px] pt-2 text-left font-medium" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>
          Earlier lessons ({past.length}) {showPast ? "▲" : "▼"}
        </button>
      )}
      {showPast && past.map((l) => row(l, 1, true))}
    </div>
  );
}

function LessonRow({ lesson, n, onEdit, highlight, folded, onUnfold, notifyEmail, skills, topics, work, stats, reload }: { lesson: Lesson; n: number; onEdit: () => void; highlight?: boolean; folded?: boolean; onUnfold?: () => void; notifyEmail: string | null } & Omit<PlanProps, "student" | "lessons">) {
  const [picking, setPicking] = useState(false);
  const [booking, setBooking] = useState(false);
  const mine = topics.filter((t) => t.lesson_id === lesson.id).sort((a, b) => a.position - b.position);
  const tiles = mine.map((t) => skills.find((s) => s.id === t.skill_id)).filter(Boolean) as Skill[];
  const lessonWork = work.filter((w) => w.lesson_id === lesson.id);
  if (folded) return (
    <button type="button" onClick={onUnfold} className={`${card} flex min-h-[44px] w-full items-center justify-between gap-2 py-3 text-left`}>
      <span className="min-w-0"><span className="block truncate text-sm font-medium">{lesson.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{fmtWhen(lesson.starts_at)} · {tiles.map((t) => t.title).join(", ") || "no topics yet"}</span></span>
      <span aria-hidden className="text-muted-foreground">▼</span>
    </button>
  );
  async function toggle(s: Skill) {
    const on = mine.find((t) => t.skill_id === s.id);
    if (on) await supabase.from("lesson_topics").delete().eq("lesson_id", lesson.id).eq("skill_id", s.id);
    else await supabase.from("lesson_topics").insert({ lesson_id: lesson.id, skill_id: s.id, position: (mine.at(-1)?.position ?? 0) + 1 });
    await reload();
  }
  return (
    <div className={`${card} ${highlight ? "border-primary" : ""} ${lesson.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-medium">{/^lesson\b/i.test(lesson.title) ? "" : `${n}. `}{lesson.title}{lesson.status === "cancelled" ? " (cancelled)" : lesson.status === "done" ? " ✓" : ""}
            {lesson.status === "draft" && <span className="ml-2 rounded-full border border-dashed border-slate-400 px-2 py-0.5 text-xs font-normal text-slate-700">Draft</span>}</p>
          <p className="text-sm text-muted-foreground">{fmtWhen(lesson.starts_at)}{lesson.notified_at ? " · email sent" : ""}{lesson.reminded_at ? " · reminder sent" : ""}</p>
        </div>
        <span className="flex shrink-0 flex-wrap gap-1">
          {lesson.status === "draft" && !booking && <button type="button" className={btn} onClick={() => setBooking(true)}>Book</button>}
          {lesson.meet_url && lesson.status !== "draft" && <a href={hostMeetUrl(lesson.meet_url)} target="_blank" rel="noopener noreferrer" className={`${btn} whitespace-nowrap !no-underline`} title="Opens as studio@williamparsons.me, the host, so you can let him in">Join Meet</a>}
          {lesson.status !== "cancelled" && lesson.status !== "done" && <Link href={`/tutor/${lesson.student_id}/as/preview/${lesson.id}`} className={`${btnGhost} whitespace-nowrap !no-underline`} title="What he sees before the lesson: topics and labels, not the questions">His preview</Link>}
          <button type="button" className={btnGhost} onClick={() => setPicking(!picking)} aria-expanded={picking}>{picking ? "Done" : "Topics"}</button>
          <button type="button" className={btnGhost} onClick={onEdit}>Edit</button>
        </span>
      </div>
      {booking && <div className="mt-3"><BookButton lesson={lesson} email={notifyEmail} startOpen onCancel={() => setBooking(false)} onBooked={reload} /></div>}
      {lesson.focus && <p className="mt-2 text-sm">{lesson.focus}</p>}
      {tiles.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tiles.map((s, i) => { const t = tileStats(s, stats); return <TopicTile key={s.id} title={s.title} strand={s.subject} years={s.years} {...t} order={i + 1} />; })}
        </div>
      )}
      {!tiles.length && !picking && <p className="mt-2 text-sm text-muted-foreground">No topics yet. Tap Topics to choose.</p>}
      {picking && <TilePicker skills={skills} stats={stats} selected={mine.map((t) => t.skill_id)} onToggle={toggle} />}
      {lessonWork.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {lessonWork.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-2">
              <span>{lessonWork.length > 1 ? `${w.title} · ` : ""}{w.kind === "practice" || w.kind === "timed_test" ? `${w.questions.length} questions${w.kind === "timed_test" ? " (timed)" : ""}` : `${w.title} (${w.kind})`}<span className="text-muted-foreground"> · {w.status === "done" ? "done" : w.status === "in_progress" ? "started" : "not started"}</span></span>
              {(w.kind === "practice" || w.kind === "timed_test") && <Link href={`/tutor/${lesson.student_id}/live/${w.id}`} className={btnGhost}>{lesson.status === "draft" ? "Practice run" : "Live"}</Link>}
            </li>
          ))}
        </ul>
      )}
      {lesson.homework && <p className="mt-2 text-sm text-muted-foreground">Between lessons: {lesson.homework}</p>}
    </div>
  );
}

/** Choose topics by tapping tiles, grouped by subject. Order follows the order you tap them. */
function TilePicker({ skills, stats, selected, onToggle }: { skills: Skill[]; stats: StatMap; selected: string[]; onToggle: (s: Skill) => Promise<void> }) {
  const all = [...new Set(skills.map((s) => s.subject))].sort(bySubject);
  const [only, setOnly] = useState<string>(all[0] ?? "");
  const [busy, setBusy] = useState(false);
  if (!skills.length) return <p className="mt-3 text-sm text-muted-foreground">Add topic tiles in the Topics tab first.</p>;
  const subjects = only === "All" ? all : [only];
  return (
    <div className="mt-3 space-y-3 rounded-md border border-dashed border-border p-3">
      <div className="flex flex-wrap gap-1" role="group" aria-label="Show topics for">
        {[...all, "All"].map((x) => (
          <button key={x} type="button" aria-pressed={only === x} onClick={() => setOnly(x)}
            className={`min-h-[40px] rounded-full border px-3 text-sm ${only === x ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{x}</button>
        ))}
      </div>
      {subjects.map((sub) => (
        <div key={sub}>
          <p className="mb-1 text-xs font-medium text-muted-foreground">{sub}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {skills.filter((s) => s.subject === sub).map((s) => {
              const i = selected.indexOf(s.id);
              return <TopicTile key={s.id} title={s.title} strand={s.strand} years={s.years} {...tileStats(s, stats)} selected={i >= 0} order={i >= 0 ? i + 1 : undefined}
                onClick={busy ? undefined : async () => { setBusy(true); await onToggle(s); setBusy(false); }} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Start times every 15 minutes, 07:00 to 21:45, plus the lesson's current time if it's off the grid. */
function timeSlots(current?: string): string[] {
  const out: string[] = [];
  for (let m = 7 * 60; m <= 21 * 60 + 45; m += 15) out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  if (current && !out.includes(current)) out.push(current), out.sort();
  return out;
}

function LessonForm({ student, lesson, lessons, onDone }: { student: Full; lesson: Lesson | null; lessons: Lesson[]; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    title: lesson?.title ?? `Lesson ${lessons.length + 1}`,
    // A new draft starts a week after the last lesson, at the same time; change it any time before booking.
    starts: lesson ? toLocalInput(lesson.starts_at) : lessons.length ? toLocalInput(new Date(+new Date(lessons[lessons.length - 1].starts_at) + 7 * 86400000).toISOString()) : "",
    minutes: lesson ? String(Math.round((+new Date(lesson.ends_at) - +new Date(lesson.starts_at)) / 60000)) : "60",
    focus: lesson?.focus ?? "", plan: lesson?.plan ?? "", homework: lesson?.homework ?? "",
    meet_url: lesson?.meet_url ?? student.meet_url ?? "", location: lesson?.location ?? "", status: lesson?.status ?? "draft",
    mode: (lesson?.mode ?? "online") as "online" | "in_person",
  });
  const [current, setCurrent] = useState<Lesson | null>(lesson);
  const [cal, setCal] = useState<{ connected: boolean | null; busy: "" | "event" | "invite" | "connect"; msg: string | null }>({ connected: null, busy: "", msg: null });
  useEffect(() => { void callFunction<{ connected: boolean }>("lesson-calendar", { action: "status" }).then((r) => setCal((c) => ({ ...c, connected: !!r.connected }))); }, []);
  // Everything the calendar event needs, in the order William fills them in.
  const needs = [!f.title.trim() && "title", !f.starts.slice(0, 10) && "date", !f.starts.slice(11, 16) && "start time", !f.minutes && "length",
    !f.focus.trim() && "aim", !f.homework.trim() && "between lessons", f.mode === "in_person" && !f.location.trim() && "place"].filter(Boolean) as string[];
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error" | "draft">(lesson ? "saved" : "draft");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const original = useRef<Lesson | null>(lesson);        // how the lesson was when the form opened (for emails and the calendar)
  const latest = useRef(current); latest.current = current;
  const pending = useRef<Promise<Lesson | null> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadedNotes = useRef(!lesson);

  useEffect(() => {
    if (lesson) supabase.from("lesson_notes").select("notes").eq("lesson_id", lesson.id).maybeSingle().then(({ data }) => { setNotes(data?.notes ?? ""); loadedNotes.current = true; });
  }, [lesson]);

  /** Save what's in the form. No emails here: those go once, when he closes the form. */
  async function persist(): Promise<Lesson | null> {
    if (!f.starts || !f.title.trim()) { setSaveState("draft"); return latest.current; }
    setSaveState("saving"); setError(null);
    const starts_at = fromLocalInput(f.starts);
    const ends_at = new Date(+new Date(starts_at) + Number(f.minutes || 60) * 60000).toISOString();
    const row = { student_id: student.id, title: f.title.trim(), starts_at, ends_at, focus: f.focus || null, plan: f.plan || null, homework: f.homework || null,
      meet_url: f.mode === "online" ? f.meet_url || null : null, location: f.mode === "in_person" ? f.location || null : null, mode: f.mode, status: f.status as Lesson["status"] };
    const before = latest.current;
    const res = before
      ? await supabase.from("lessons").update(row).eq("id", before.id).select().single()
      : await supabase.from("lessons").insert(row).select().single();
    if (res.error) { setSaveState("error"); setError(res.error.message); return null; }
    const saved = res.data as Lesson;
    setCurrent(saved); latest.current = saved;
    if (loadedNotes.current && (notes || before)) await supabase.from("lesson_notes").upsert({ lesson_id: saved.id, notes });
    // The lesson's own questions carry its name, so a rename shows everywhere (Live, Teach, his to-do list).
    if (before && before.title !== saved.title) {
      const { data: work } = await supabase.from("assignments").select("id").eq("lesson_id", saved.id);
      if (work?.length === 1) await supabase.from("assignments").update({ title: saved.title.replace(/^lesson\s*\d+\s*:\s*/i, "") }).eq("id", work[0].id);
    }
    setSaveState("saved");
    return saved;
  }
  const flush = async () => { clearTimeout(timer.current); if (pending.current) await pending.current; pending.current = persist(); return pending.current; };

  // Autosave a moment after each change.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    clearTimeout(timer.current);
    setSaveState(f.starts && f.title.trim() ? "saving" : "draft");
    timer.current = setTimeout(() => { void flush(); }, 700);
    return () => clearTimeout(timer.current);
  }, [JSON.stringify(f), notes]);

  /** Close: finish saving, send the email once if needed, and bring the calendar event (and Jing's copy) up to date. */
  async function close() {
    const saved = await flush();
    const was = original.current;
    if (saved) {
      let kind: "scheduled" | "updated" | "cancelled" | null = null;
      if (saved.status === "draft") kind = null;
      else if (!was) kind = "scheduled";
      else if (saved.status === "cancelled" && was.status !== "cancelled") kind = "cancelled";
      else if ((was.starts_at !== saved.starts_at || was.ends_at !== saved.ends_at) && saved.status === "scheduled") kind = "updated";
      if (email && kind && saved.status !== "done") {
        const r = await callFunction("lesson-notify", { lesson_id: saved.id, kind });
        if (r.error) { setError(`Saved, but the email didn't send: ${r.error}`); return; }
      }
      const changed = !was || ["title", "starts_at", "ends_at", "focus", "homework", "location", "mode"].some((k) => (was as Record<string, unknown>)[k] !== (saved as Record<string, unknown>)[k]);
      if (saved.calendar_event_id && saved.status !== "cancelled" && changed && was?.calendar_event_id) {
        const r = await callFunction("lesson-calendar", { action: "create", lesson_id: saved.id });
        if (r.error) { setError(`Saved, but the calendar event didn't update: ${r.error}`); return; }
      }
    }
    await onDone();
  }

  async function connectCalendar() {
    setCal((c) => ({ ...c, busy: "connect", msg: null }));
    const r = await callFunction<{ url: string }>("lesson-calendar", { action: "connect" });
    if (r.error || !r.url) { setCal((c) => ({ ...c, busy: "", msg: r.error ?? "Couldn't start the Google sign-in." })); return; }
    window.open(r.url, "_blank", "noopener");
    setCal((c) => ({ ...c, busy: "", msg: "Press Allow in the Google tab as studio@williamparsons.me, then come back and press Check again." }));
  }
  async function makeEvent() {
    setCal((c) => ({ ...c, busy: "event", msg: null }));
    const saved = await flush();
    if (!saved) { setCal((c) => ({ ...c, busy: "" })); return; }
    const r = await callFunction<{ calendar_url: string; meet_url: string | null; updated: boolean }>("lesson-calendar", { action: "create", lesson_id: saved.id });
    if (r.error) { setCal((c) => ({ ...c, busy: "", msg: r.error!, connected: /connect/i.test(r.error!) ? false : c.connected })); return; }
    setF((x) => ({ ...x, meet_url: r.meet_url ?? x.meet_url }));
    setCurrent({ ...saved, calendar_url: r.calendar_url, meet_url: r.meet_url ?? saved.meet_url, calendar_event_id: saved.calendar_event_id ?? "new" });
    if (original.current) original.current = { ...original.current, calendar_event_id: saved.calendar_event_id ?? "new" };
    setCal((c) => ({ ...c, busy: "", msg: r.updated ? "Calendar event updated." : f.mode === "online" ? "Event created with a Google Meet link." : "Event created." }));
  }
  async function invite() {
    if (!current) return;
    setCal((c) => ({ ...c, busy: "invite", msg: null }));
    const r = await callFunction<{ invited: string; at: string }>("lesson-calendar", { action: "invite", lesson_id: current.id });
    if (r.error) { setCal((c) => ({ ...c, busy: "", msg: r.error! })); return; }
    setCurrent({ ...current, invited_at: r.at, invited_email: r.invited });
    setCal((c) => ({ ...c, busy: "", msg: `Invite sent to ${r.invited}.` }));
  }

  const [confirming, setConfirming] = useState(false);
  async function remove() {
    if (!current) { await onDone(); return; }
    clearTimeout(timer.current);
    await supabase.from("lessons").delete().eq("id", current.id);
    await onDone();
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void flush(); }} className={`${card} relative grid gap-3 sm:grid-cols-2`}>
      <div className="flex items-center justify-between sm:col-span-2">
        <p className="font-medium">{f.status === "draft" ? (current ? "Edit draft" : "New draft lesson") : current ? "Edit lesson" : "New lesson"}</p>
        <span className="inline-flex min-h-[32px] items-center gap-1.5 text-sm" role="status" aria-live="polite">
          {saveState === "saving" ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />Saving…</>
            : saveState === "saved" ? <><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white" aria-hidden>✓</span>Saved</>
            : saveState === "error" ? <span className="text-red-700">Not saved</span>
            : <span className="text-muted-foreground">Saves once it has a title and date</span>}
        </span>
      </div>
      <label className={`${label} sm:col-span-2`}>Title<input className={input} value={f.title} onChange={set("title")} required /></label>
      <div className={`${label} sm:col-span-2`}>Starts (UK time)
        <div className="mt-1 flex flex-wrap gap-2">
          <input aria-label="Date" className={`${input} mt-0 w-auto`} type="date" value={f.starts.slice(0, 10)} required
            onChange={(e) => setF({ ...f, starts: e.target.value ? `${e.target.value}T${f.starts.slice(11, 16) || "15:00"}` : "" })} />
          <select aria-label="Start time" className={`${input} mt-0 w-auto`} value={f.starts.slice(11, 16)} disabled={!f.starts}
            onChange={(e) => setF({ ...f, starts: `${f.starts.slice(0, 10)}T${e.target.value}` })}>
            {timeSlots(f.starts.slice(11, 16)).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <label className={`${label} sm:col-span-2`}>Length: <span className="font-semibold">{f.minutes} minutes</span>
        <input type="range" min={30} max={120} step={15} value={Math.min(120, Math.max(30, Number(f.minutes) || 60))} onChange={set("minutes")}
          aria-valuetext={`${f.minutes} minutes`} className="mt-2 block h-8 w-full accent-primary" />
        <span className="flex justify-between text-xs text-muted-foreground"><span>30</span><span>45</span><span>60</span><span>75</span><span>90</span><span>105</span><span>120</span></span>
      </label>
      <label className={`${label} sm:col-span-2`}>Aim, one line (goes in the email)<input className={input} value={f.focus} onChange={set("focus")} placeholder="e.g. check-up: what he knows across maths and science" /></label>
      <label className={`${label} sm:col-span-2`}>Between lessons (the pupil sees this)<input className={input} value={f.homework} onChange={set("homework")} /></label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Where</legend>
        <div className="mt-1 flex flex-wrap gap-2" role="radiogroup">
          {(["online", "in_person"] as const).map((m) => (
            <label key={m} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border px-3 text-sm ${f.mode === m ? "border-primary bg-primary/10 font-medium" : "border-border bg-card"}`}>
              <input type="radio" name="mode" className="h-4 w-4" checked={f.mode === m} onChange={() => setF({ ...f, mode: m })} />{m === "online" ? "Online (Google Meet)" : "In person"}
            </label>
          ))}
        </div>
        {f.mode === "in_person"
          ? <label className={`${label} mt-2`}>Place<input className={input} value={f.location} onChange={set("location")} placeholder="e.g. 12 Example Road, London" /></label>
          : <label className={`${label} mt-2`}>Meet link (the same one every lesson; change the usual one in Profile)<input className={input} value={f.meet_url} onChange={set("meet_url")} placeholder="https://meet.google.com/…" /></label>}
      </fieldset>
      <label className={`${label} sm:col-span-2`}>Private notes (only you)<textarea className={`${input} py-2`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {lesson && f.status !== "draft" && (
        <label className={label}>Status<select className={input} value={f.status} onChange={set("status")}>
          <option value="scheduled">Booked</option><option value="done">Done</option><option value="cancelled">Cancelled</option>
        </select></label>
      )}
      {f.status === "draft" ? (
        <section className="rounded-md border border-dashed border-slate-400 bg-background p-3 sm:col-span-2" aria-label="Booking">
          <p className="text-sm font-medium">Draft: only you can see it</p>
          <p className="mt-1 text-sm text-muted-foreground">Add topics and questions, then use Practice run to try it. Nothing goes to {student.notify_email ?? "the parent"} or the calendar until you book.</p>
          {current && <div className="mt-2"><BookButton lesson={{ ...current, starts_at: f.starts ? fromLocalInput(f.starts) : current.starts_at }} email={student.notify_email} before={flush} onBooked={onDone} /></div>}
        </section>
      ) : (
      <section className="rounded-md border border-border bg-background p-3 sm:col-span-2" aria-label="Calendar">
        <p className="text-sm font-medium">Calendar (studio@williamparsons.me)</p>
        {cal.connected === false ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={btn} disabled={cal.busy === "connect"} onClick={() => void connectCalendar()}>Connect calendar</button>
            <button type="button" className={btnGhost} onClick={() => void callFunction<{ connected: boolean }>("lesson-calendar", { action: "status" }).then((r) => setCal((c) => ({ ...c, connected: !!r.connected, msg: r.connected ? "Connected ✓" : "Not connected yet." })))}>Check again</button>
          </div>
        ) : (
          <>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={!!needs.length || cal.busy !== "" || cal.connected === null} onClick={() => void makeEvent()}>
                {cal.busy === "event" ? "Creating…" : current?.calendar_event_id ? "Update calendar event" : "Create calendar event"}
              </button>
              {current?.calendar_event_id && (
                <button type="button" className={current.invited_at ? btnGhost : btn} disabled={cal.busy !== "" || !student.parent_email} onClick={() => void invite()}>
                  {cal.busy === "invite" ? "Sending…" : current.invited_at ? "Send invite to parent again" : "Send invite to parent"}
                </button>
              )}
            </div>
            {needs.length > 0 && <p className="mt-1 text-xs text-muted-foreground">Fill in the {needs.join(", ")} first.</p>}
            {current?.calendar_url && (
              <p className="mt-2 text-sm"><a href={current.calendar_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">Open in Google Calendar</a>
                {current.mode !== "in_person" && f.meet_url && <> · <a href={f.meet_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{f.meet_url.replace("https://", "")}</a></>}</p>
            )}
            {current?.calendar_event_id && <p className="mt-1 text-xs text-muted-foreground">{current.invited_at ? `Invite sent to ${current.invited_email} ${fmtWhen(current.invited_at)}. Changes you save update her copy.` : student.parent_email ? `The invite goes to ${student.parent_email}.` : "Add the parent's email in Profile to send an invite."}</p>}
          </>
        )}
        {cal.msg && <p className="mt-2 text-sm" aria-live="polite">{cal.msg}</p>}
      </section>
      )}
      {f.status !== "draft" && <label className="flex min-h-[44px] items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-5 w-5" checked={email} onChange={(e) => setEmail(e.target.checked)} />Email {student.notify_email} when you close, if it's new, moved or cancelled</label>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="button" className={btn} onClick={() => void close()} disabled={saveState === "saving"}>Close</button>
        <button type="button" className={`${btnGhost} text-red-700`} onClick={() => setConfirming(true)}>Delete</button>
      </div>
      <p className="text-xs text-muted-foreground sm:col-span-2">{f.status === "draft" ? "Changes save as you type." : "Changes save as you type. Emails and calendar updates go when you press Close."}</p>
      {confirming && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-md bg-background/80 p-4" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
          <div className={`${card} max-w-sm shadow-lg`}>
            <p id="del-title" className="font-medium">Delete {f.title.trim() || "this lesson"}?</p>
            <p className="mt-1 text-sm text-muted-foreground">This can't be undone. To keep a record instead, set its status to Cancelled.{current?.calendar_event_id ? " Its Google Calendar event stays; delete that in Calendar." : ""}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className={btnGhost} autoFocus onClick={() => setConfirming(false)}>Keep it</button>
              <button type="button" className={`${btn} !bg-red-700`} onClick={() => void remove()}>Delete</button>
            </div>
          </div>
        </div>
      )}
      <ErrorNote text={error} />
    </form>
  );
}

/** Book a draft: it becomes a real lesson he can see, and the booking email goes. Asks first, since the email can't be unsent. */
function BookButton({ lesson, email, before, onBooked, startOpen, onCancel }: { lesson: Lesson; email: string | null; before?: () => Promise<Lesson | null>; onBooked: () => Promise<void>; startOpen?: boolean; onCancel?: () => void }) {
  const [asking, setAsking] = useState(!!startOpen);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const past = new Date(lesson.starts_at) < new Date();
  async function book() {
    setBusy(true); setErr(null);
    if (before) await before();
    const { error } = await supabase.from("lessons").update({ status: "scheduled" }).eq("id", lesson.id);
    if (error) { setBusy(false); setErr(error.message); return; }
    if (email) {
      const r = await callFunction("lesson-notify", { lesson_id: lesson.id, kind: "scheduled" });
      if (r.error) { setBusy(false); setErr(`Booked, but the email didn't send: ${r.error}`); return; }
    }
    setBusy(false); setAsking(false);
    await onBooked();
  }
  if (!asking) return <button type="button" className={btn} onClick={() => setAsking(true)}>Book</button>;
  return (
    <div className="flex flex-col gap-2 rounded-md border border-primary/40 bg-primary/5 p-3 text-sm" role="group" aria-label="Book this lesson">
      {past ? <span className="text-red-700">Its date has passed. Edit the date first.</span>
        : <span>Book for {fmtWhen(lesson.starts_at)}{email ? ` and email ${email}` : ""}? He'll see it and its questions straight away.</span>}
      <span className="flex gap-2">
        <button type="button" className={btn} disabled={busy || past} onClick={() => void book()}>{busy ? "Booking…" : "Book it"}</button>
        <button type="button" className={btnGhost} onClick={() => { setAsking(false); onCancel?.(); }}>Not yet</button>
      </span>
      {err && <span className="text-red-700">{err}</span>}
    </div>
  );
}

// ---------------- Topics (the tile library he works through) ----------------

function Topics({ studentId, skills, lessons, topics, stats, reload }: { studentId: string; skills: Skill[]; lessons: Lesson[]; topics: LessonTopic[]; stats: StatMap; reload: () => Promise<void> }) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ subject: "Maths", strand: "", title: "" });
  const subjects = useMemo(() => [...new Set(skills.map((s) => s.subject))].sort(bySubject), [skills]);
  const have = new Set(skills.map((s) => s.topic_key).filter(Boolean));
  const missing = TOPICS.filter((t) => !have.has(t.key));

  async function setStatus(s: Skill, status: SkillStatus) {
    const lastLesson = [...lessons].reverse().find((l) => l.starts_at <= new Date().toISOString());
    await supabase.from("skills").update({ status, status_manual: true, lesson_id: status === "not_started" ? null : (s.lesson_id ?? lastLesson?.id ?? null) }).eq("id", s.id);
    await reload();
  }
  async function backToAuto(s: Skill) {
    await supabase.from("skills").update({ status_manual: false, status: autoStatus(s.topic_key ? stats.get(s.topic_key) : undefined) }).eq("id", s.id);
    await reload();
  }
  const [bankCounts, setBankCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    supabase.from("bank_questions").select("topic_key").eq("archived", false).then(({ data }) => {
      const c: Record<string, number> = {};
      for (const r of (data as { topic_key: string | null }[] | null) ?? []) if (r.topic_key) c[r.topic_key] = (c[r.topic_key] ?? 0) + 1;
      setBankCounts(c);
    });
  }, []);
  async function setYears(s: Skill, years: number[]) {
    await supabase.from("skills").update({ years }).eq("id", s.id);
    await reload();
  }
  async function addCatalogue(key: string) {
    const t = topicByKey.get(key)!;
    await supabase.from("skills").insert({ student_id: studentId, subject: t.subject, strand: t.strand, title: t.title, topic_key: t.key, sort_order: TOPICS.indexOf(t) + 1, years: TOPIC_YEARS[t.key] ?? [] });
    await reload();
  }
  async function addCustom(e: FormEvent) {
    e.preventDefault();
    if (!f.title.trim()) return;
    await supabase.from("skills").insert({ student_id: studentId, subject: f.subject.trim(), strand: f.strand.trim() || "General", title: f.title.trim(), sort_order: skills.length + 100 });
    setF({ ...f, title: "" });
    await reload();
  }
  async function remove(s: Skill) {
    if (!window.confirm(`Remove the "${s.title}" tile? Its answers stay in Insights.`)) return;
    await supabase.from("skills").delete().eq("id", s.id);
    setOpen(null);
    await reload();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Tiles move by themselves from his answers: {AUTO_RULE} Tap a tile to set it by hand (it then stays put until you press "Back to automatic"), or to find its questions in the bank. Colours show his accuracy.</p>
      {subjects.map((sub) => {
        const list = skills.filter((s) => s.subject === sub);
        const score = list.reduce((a, s) => a + STATUS_VALUE[s.status], 0);
        return (
          <section key={sub} className={card}>
            <Bar label={sub} value={score} max={list.length * 3} />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((s) => {
                const t = tileStats(s, stats);
                const inLessons = topics.filter((x) => x.skill_id === s.id).map((x) => lessons.findIndex((l) => l.id === x.lesson_id) + 1).filter((n) => n > 0);
                return (
                  <div key={s.id} className={open === s.id ? "col-span-full" : ""}>
                    <TopicTile title={s.title} years={s.years} strand={`${STATUS_LABEL[s.status]}${s.status_manual ? " (set by you)" : ""}${inLessons.length ? ` · lesson ${[...inLessons].sort((a, b) => a - b).join(", ")}` : ""}`} {...t} quietUntried selected={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} />
                    {open === s.id && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-background p-2">
                        <span className="w-full text-xs text-muted-foreground">Where is he with this? {s.status_manual ? "You set this by hand." : `Automatic from his answers${t.answered ? ` (${t.pct}% of ${t.answered})` : ""}; tap one to set it yourself.`} {s.detail ? `(${s.detail})` : ""}</span>
                        {STATUS_ORDER.map((st) => (
                          <button key={st} type="button" aria-pressed={s.status === st} onClick={() => void setStatus(s, st)}
                            className={`min-h-[44px] rounded-md border px-3 text-sm ${s.status === st ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{STATUS_LABEL[st]}</button>
                        ))}
                        {s.status_manual && s.topic_key && <button type="button" className="min-h-[44px] px-2 text-sm text-primary underline" onClick={() => void backToAuto(s)}>Back to automatic ({STATUS_LABEL[autoStatus(stats.get(s.topic_key))]})</button>}
                        {s.topic_key && <Link href={`/tutor/questions?topic=${encodeURIComponent(s.topic_key)}`} className="w-full text-sm text-primary underline">{bankCounts[s.topic_key] ? `${bankCounts[s.topic_key]} question${bankCounts[s.topic_key] === 1 ? "" : "s"} on this topic in the question bank →` : "No questions on this topic in the bank yet. Write one →"}</Link>}
                        <span className="w-full text-xs text-muted-foreground">Which school years? (tap to change)</span>
                        <span className="flex w-full flex-wrap gap-1" role="group" aria-label="School years">
                          {[4, 5, 6, 7, 8].map((y) => { const on = s.years?.includes(y); return (
                            <button key={y} type="button" aria-pressed={on} onClick={() => void setYears(s, on ? s.years.filter((x) => x !== y) : [...(s.years ?? []), y].sort((a, b) => a - b))}
                              className={`min-h-[40px] min-w-[52px] rounded-md border px-2 text-sm font-medium ${on ? YEAR_CLASS[y] : "border-border bg-card text-muted-foreground"}`}>Year {y}</button>
                          ); })}
                        </span>
                        <button type="button" className="ml-auto min-h-[44px] px-2 text-xs text-red-700 underline" onClick={() => void remove(s)}>Remove tile</button>
                        {s.self_rating ? <span className="w-full text-xs text-muted-foreground">He says: {["Not yet", "Getting there", "Got it"][s.self_rating - 1]}</span> : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <button type="button" className={btnGhost} onClick={() => setAdding(!adding)} aria-expanded={adding}>{adding ? "Close" : "+ Add topics"}</button>
      {adding && (
        <div className={`${card} space-y-3`}>
          {missing.length > 0 && (
            <>
              <p className="text-sm">Tap to add from the 11+ map:</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {missing.map((t) => <TopicTile key={t.key} title={t.title} strand={t.subject} years={TOPIC_YEARS[t.key]} pct={null} answered={0} rag="none" onClick={() => void addCatalogue(t.key)} />)}
              </div>
            </>
          )}
          <form onSubmit={addCustom} className="grid gap-3 border-t border-border pt-3 sm:grid-cols-3">
            <label className={label}>Subject<input className={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} list="subjects" /></label>
            <label className={label}>Strand<input className={input} value={f.strand} onChange={(e) => setF({ ...f, strand: e.target.value })} placeholder="e.g. Fractions" /></label>
            <label className={label}>Your own topic<input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
            <datalist id="subjects">{[...new Set(["Maths", "Science", "Reasoning", "Interview", "English", ...subjects])].map((x) => <option key={x} value={x} />)}</datalist>
            <button className={`${btn} sm:col-span-3`}>Add tile</button>
          </form>
        </div>
      )}
    </div>
  );
}

// ---------------- Work set (assignments, tests, sims, games) ----------------

const KIND_LABEL: Record<AssignmentKind, string> = { practice: "Practice questions", timed_test: "Timed test", simulation: "PhET simulation", game: "Game", link: "Link", reading: "Reading" };
// Games live in his arcade now, so they aren't set as work.
const SETTABLE: AssignmentKind[] = ["practice", "timed_test", "simulation", "link", "reading"];

/** "+ Set work" at the top of the Work tab. */
function SetWork({ student, lessons, reload }: { student: Full; lessons: Lesson[]; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      <button type="button" className={btn} onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Close" : "+ Set work"}</button>
      {open && <NewWork student={student} lessons={lessons} onDone={async () => { setOpen(false); await reload(); }} />}
    </div>
  );
}

export function NewWork({ student, lessons, onDone, homeworkFor }: { student: Full; lessons: Lesson[]; onDone: () => Promise<void>; homeworkFor?: string }) {
  const studentId = student.id;
  const subjects = student.subjects?.length ? student.subjects : ["Maths", "Science"];
  const [kind, setKind] = useState<AssignmentKind>("practice");
  const [f, setF] = useState({ title: "", subject: subjects[0], instructions: "", url: "", minutes: "10", due: "", lesson_id: "", sim: PHET[0].slug });
  const [bank, setBank] = useState<Awaited<ReturnType<typeof loadBank>> | null>(null);
  const [visualRows, setVisualRows] = useState<VisualRow[]>([]);
  const [picked, setPicked] = useState<BankQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const asks = kind === "timed_test" || kind === "practice";
  useEffect(() => {
    void loadBank().then(setBank);
    supabase.from("visuals").select("*").order("title").then(({ data }) => setVisualRows((data as VisualRow[] | null) ?? []));
  }, []);
  const points = asks ? pointsForSet(picked) : 10;
  const toggle = (q: BankQuestion) => setPicked((p) => (p.some((x) => x.id === q.id) ? p.filter((x) => x.id !== q.id) : [...p, q]));
  const move = (i: number, d: -1 | 1) => setPicked((p) => { const n = [...p]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (asks && !picked.length) { setError("Pick at least one question from the bank."); return; }
    setBusy(true);
    const sim = PHET.find((x) => x.slug === f.sim);
    const url = kind === "simulation" ? phetUrl(f.sim) : f.url || null;
    const topicNames = [...new Set(picked.map((q) => topicByKey.get(q.topic_key ?? "")?.title).filter(Boolean))];
    const title = f.title.trim() || (asks ? `${topicNames.slice(0, 2).join(" and ") || f.subject}${kind === "timed_test" ? " timed test" : " practice"}` : kind === "simulation" ? sim?.title : "") || KIND_LABEL[kind];
    const built = asks && bank ? toAssignment(picked, bank.links) : null;
    const { data, error: err } = await supabase.from("assignments").insert({
      student_id: studentId, kind, title, subject: f.subject || null, instructions: f.instructions || null, url,
      time_limit_seconds: kind === "timed_test" ? Math.max(1, Number(f.minutes || 10)) * 60 : null,
      questions: built?.questions ?? [], source: kind === "simulation" ? "PhET Interactive Simulations, University of Colorado Boulder (CC BY 4.0)" : null,
      due_at: f.due ? fromLocalInput(`${f.due}T18:00`) : null, lesson_id: homeworkFor ? null : f.lesson_id || null, points, homework: !!homeworkFor,
    }).select("id").single();
    if (err) { setBusy(false); setError(err.message); return; }
    if (built) {
      const { error: kErr } = await supabase.from("assignment_keys").insert({ assignment_id: data.id, answers: built.answers });
      if (kErr) { setBusy(false); setError(kErr.message); return; }
      if (built.visuals.length) await supabase.from("visual_links").insert(built.visuals.map((v) => ({ ...v, assignment_id: data.id })));
    }
    setBusy(false);
    if (homeworkFor) {
      const { count } = await supabase.from("homework_items").select("id", { count: "exact", head: true }).eq("lesson_id", homeworkFor);
      const { error: hErr } = await supabase.from("homework_items").insert({ student_id: studentId, lesson_id: homeworkFor, kind: "questions", ref: data.id, title, position: count ?? 0 });
      if (hErr) { setBusy(false); setError(hErr.message); return; }
    }
    await onDone();
  }

  return (
    <form onSubmit={submit} className={`${card} mt-3 space-y-4`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>Type<select className={input} value={kind} onChange={(e) => setKind(e.target.value as AssignmentKind)}>
          {SETTABLE.filter((k) => !homeworkFor || k === "practice" || k === "timed_test").map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select></label>
        <label className={label}>Subject<select className={input} value={f.subject} onChange={set("subject")}>
          {subjects.map((x) => <option key={x}>{x}</option>)}
        </select></label>
      </div>

      {asks && (
        <section aria-label="Questions" className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium">Questions{picked.length ? ` (${picked.length})` : ""}</p>
            <Link href="/tutor/questions" className="text-sm text-primary underline">Write new questions in the bank</Link>
          </div>
          {picked.length > 0 && (
            <ol className="space-y-1 rounded-md border border-primary/40 bg-primary/5 p-2 text-sm">
              {picked.map((q, i) => (
                <li key={q.id} className="flex items-center gap-2">
                  <span className="w-6 text-right tabular-nums text-muted-foreground">{i + 1}.</span>
                  <span className="font-mono text-xs">{q.id}</span>
                  <span className="min-w-0 flex-1 truncate"><Maths text={q.prompt.split("\n")[0]} /></span>
                  <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === 0} aria-label={`Move ${q.id} up`} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === picked.length - 1} aria-label={`Move ${q.id} down`} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" className="h-9 w-9 rounded-md border border-border" aria-label={`Remove ${q.id}`} onClick={() => toggle(q)}>×</button>
                </li>
              ))}
            </ol>
          )}
          {bank ? <BankBrowser key={f.subject} data={bank} visuals={visualRows} mode="pick" picked={picked.map((q) => q.id)} onPick={toggle} subjects={[f.subject]} /> : <Loading />}
        </section>
      )}

      {kind === "simulation" && (
        <label className={label}>Simulation<select className={input} value={f.sim} onChange={set("sim")}>
          {PHET.map((x) => <option key={x.slug} value={x.slug}>{x.title} ({x.subject})</option>)}
        </select></label>
      )}
      {(kind === "link" || kind === "reading") && <label className={label}>Link<input className={input} value={f.url} onChange={set("url")} placeholder="https://…" /></label>}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={`${label} sm:col-span-2`}>Title <span className="text-muted-foreground">(optional)</span><input className={input} value={f.title} onChange={set("title")} placeholder={asks ? "Made from the topics if you leave it blank" : ""} /></label>
        {kind === "timed_test" && <label className={label}>Time limit (minutes)<input className={input} inputMode="numeric" value={f.minutes} onChange={set("minutes")} /></label>}
        {!homeworkFor && <label className={label}>Due lesson<select className={input} value={f.lesson_id} onChange={set("lesson_id")}>
          <option value="">None</option>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}{l.status === "draft" ? " (draft)" : ""}</option>)}
        </select></label>}
        <label className={label}>Due date <span className="text-muted-foreground">(optional)</span><input className={input} type="date" value={f.due} onChange={set("due")} /></label>
        <label className={`${label} sm:col-span-2`}>Note for him <span className="text-muted-foreground">(optional)</span><textarea className={`${input} py-2`} rows={2} value={f.instructions} onChange={set("instructions")} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <button className={btn} disabled={busy || (asks && !picked.length)}>{busy ? "Setting…" : "Set it"}</button>
        <span className="text-sm text-muted-foreground">{points} points for finishing{asks ? ", worked out from the questions' years" : ""}</span>
      </div>
      <ErrorNote text={error} />
    </form>
  );
}

/** The visuals library, so William can see what he can recommend or show. */
function VisualsLibrary() {
  const [rows, setRows] = useState<VisualRow[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [only, setOnly] = useState<"" | "mine" | "phet">("");
  useEffect(() => { supabase.from("visuals").select("*").order("title").then(({ data }) => setRows((data as VisualRow[] | null) ?? [])); }, []);
  const list = rows.filter((v) => (!only || (only === "phet") === (v.kind === "phet")) && (!q.trim() || `${v.title} ${v.note} ${v.kind}`.toLowerCase().includes(q.trim().toLowerCase())));
  const shown = rows.find((v) => v.id === open);
  return (
    <section className={`${card} mb-4`} aria-label="Visuals">
      <h2 className="font-medium">Visuals ({rows.length})</h2>
      <p className="mb-2 text-sm text-muted-foreground">Your own visuals and PhET simulations. Attach them to questions in the question bank, and they're suggested in your live console when that question comes up. Tap one to preview it; "Change the numbers" lets one visual fit many questions (he can do the same on his screen).</p>
      <div className="flex flex-wrap gap-2">
        <input type="search" className={`${input} mt-0 min-w-0 flex-1`} placeholder="Find a visual" value={q} onChange={(e) => setQ(e.target.value)} />
        {([["", "All"], ["mine", "Mine"], ["phet", "PhET"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={`min-h-[44px] rounded-full border px-3 text-sm ${only === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{l}</button>
        ))}
      </div>
      <ul className="mt-2 flex max-h-[220px] flex-wrap gap-1 overflow-y-auto">
        {list.map((v) => (
          <li key={v.id}><button type="button" aria-pressed={open === v.id} onClick={() => { setOpen(open === v.id ? null : v.id); setTimeout(() => document.getElementById("visual-preview")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50); }}
            className={`min-h-[36px] rounded-full border px-3 text-sm ${open === v.id ? "border-primary bg-primary/10" : "border-border bg-card"}`}>{v.title}</button></li>
        ))}
      </ul>
      {shown && <div id="visual-preview" className="mt-3 scroll-mt-4 rounded-md border border-border p-3"><Visual key={shown.id} kind={shown.kind} params={shown.params} title={shown.title} reveal tunable />{shown.note && <p className="mt-1 text-xs text-muted-foreground">{shown.note}</p>}</div>}
    </section>
  );
}

// ---------------- Profile ----------------

function ProfileTab({ student, reload }: { student: Full; reload: () => Promise<void> }) {
  const [f, setF] = useState({
    display_name: student.profiles.display_name, year_group: student.year_group ?? "", school: student.school ?? "",
    goals: student.goals?.length ? student.goals : student.goal ? [student.goal] : [], interests: student.interests ?? [], subjects: student.subjects ?? [],
    profile_notes: student.profile_notes ?? "", parent_name: student.parent_name ?? "", parent_email: student.parent_email ?? "", notify_email: student.notify_email, meet_url: student.meet_url ?? "",
  });
  const [opts, setOpts] = useState<Record<"interest" | "school" | "goal", string[]>>({ interest: [], school: [], goal: [] });
  const [stage, setStage] = useState(SUBJECTS_BY_STAGE.find((st) => (student.subjects ?? []).every((x) => st.subjects.includes(x)))?.stage ?? SUBJECTS_BY_STAGE[0].stage);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (k: "display_name" | "year_group" | "school" | "profile_notes" | "parent_name" | "parent_email" | "notify_email" | "meet_url") => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const loadOpts = () => supabase.from("profile_options").select("kind, value").order("value").then(({ data }) => {
    const o: Record<"interest" | "school" | "goal", string[]> = { interest: [], school: [], goal: [] };
    for (const r of (data as { kind: "interest" | "school" | "goal"; value: string }[] | null) ?? []) o[r.kind].push(r.value);
    setOpts(o);
  });
  useEffect(() => { void loadOpts(); }, []);
  async function addOption(kind: "interest" | "school" | "goal", value: string) {
    const v = value.trim();
    if (!v) return;
    await supabase.from("profile_options").upsert({ kind, value: v });
    await loadOpts();
    if (kind === "school") setF((x) => ({ ...x, school: v }));
    else setF((x) => { const k = kind === "goal" ? "goals" : "interests"; return x[k].includes(v) ? x : { ...x, [k]: [...x[k], v] }; });
  }
  const toggleIn = (k: "goals" | "interests" | "subjects", v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });

  // Autosave, like the lesson form: a moment after each change.
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "error">("");
  const firstRun = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    clearTimeout(saveTimer.current);
    setSaveState("saving");
    saveTimer.current = setTimeout(() => { void save(); }, 700);
    return () => clearTimeout(saveTimer.current);
  }, [JSON.stringify(f)]);

  async function save() {
    setError(null);
    if (!f.display_name.trim()) { setSaveState("error"); setError("Give him a name, then it saves."); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.notify_email.trim())) { setSaveState("error"); setError("\"Lesson emails go to\" needs an email address, then it saves."); return; }
    if (f.meet_url.trim() && !/^https:\/\/\S+$/.test(f.meet_url.trim())) { setSaveState("error"); setError("The Meet link needs to start with https://, then it saves."); return; }
    const [a, b] = await Promise.all([
      supabase.from("profiles").update({ display_name: f.display_name.trim() }).eq("id", student.id),
      supabase.from("students").update({
        year_group: f.year_group || null, school: f.school || null, goals: f.goals, goal: f.goals.join(", ") || null, subjects: f.subjects,
        profile_notes: f.profile_notes || null, interests: f.interests, parent_name: f.parent_name || null,
        parent_email: f.parent_email || null, notify_email: f.notify_email.trim(), meet_url: f.meet_url.trim() || null,
      }).eq("id", student.id),
    ]);
    if (a.error || b.error) { setSaveState("error"); setError((a.error ?? b.error)!.message); return; }
    setSaveState("saved");
    await reload();
  }
  const chipCls = (on: boolean) => `min-h-[40px] rounded-full border px-3 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`;
  const stageSubjects = SUBJECTS_BY_STAGE.find((x) => x.stage === stage)?.subjects ?? [];

  async function resetPassword() {
    setError(null); setMsg(null);
    const r = await callFunction("admin-users", { action: "set_password", user_id: student.id, password: pw });
    if (r.error) { setError(r.error); return; }
    setPw(""); setMsg("Password changed.");
  }

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); clearTimeout(saveTimer.current); void save(); }} className={`${card} grid gap-4 sm:grid-cols-2`}>
        <div className="flex items-center justify-between sm:col-span-2">
          <p className="font-medium">Profile</p>
          <span className="inline-flex min-h-[32px] items-center gap-1.5 text-sm" role="status" aria-live="polite">
            {saveState === "saving" ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />Saving…</>
              : saveState === "saved" ? <><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white" aria-hidden>✓</span>Saved</>
              : saveState === "error" ? <span className="text-red-700">Not saved</span>
              : <span className="text-muted-foreground">Changes save as you go</span>}
          </span>
        </div>
        <label className={label}>Name<input className={input} value={f.display_name} onChange={set("display_name")} /></label>
        <label className={label}>Year group<select className={input} value={f.year_group} onChange={set("year_group")}>
          <option value="">Choose</option>{Array.from({ length: 10 }, (_, i) => `Year ${i + 4}`).map((y) => <option key={y}>{y}</option>)}
        </select></label>
        <div className={`${label} sm:col-span-2`}>School
          <div className="mt-1 flex flex-wrap gap-2">
            <select aria-label="School" className={`${input} mt-0 w-auto min-w-[220px]`} value={f.school} onChange={set("school")}>
              <option value="">Choose</option>{[...new Set([...opts.school, ...(f.school ? [f.school] : [])])].map((x) => <option key={x}>{x}</option>)}
            </select>
            <AddOption placeholder="Add a school" onAdd={(v) => void addOption("school", v)} />
          </div>
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm">Subjects with him</legend>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <select aria-label="Stage" className={`${input} mt-0 w-auto`} value={stage} onChange={(e) => setStage(e.target.value)}>
              {SUBJECTS_BY_STAGE.map((x) => <option key={x.stage}>{x.stage}</option>)}
            </select>
            {stageSubjects.map((x) => <button key={x} type="button" aria-pressed={f.subjects.includes(x)} className={chipCls(f.subjects.includes(x))} onClick={() => toggleIn("subjects", x)}>{x}</button>)}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{f.subjects.length ? `Chosen: ${f.subjects.join(", ")}. Only these appear when you set work.` : "Pick the subjects you teach him. Only these appear when you set work."}</p>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm">Aiming for</legend>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {[...new Set([...opts.goal, ...f.goals])].map((x) => <button key={x} type="button" aria-pressed={f.goals.includes(x)} className={chipCls(f.goals.includes(x))} onClick={() => toggleIn("goals", x)}>{x}</button>)}
            <AddOption placeholder="Add a goal" onAdd={(v) => void addOption("goal", v)} />
          </div>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm">Interests</legend>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {[...new Set([...opts.interest, ...f.interests])].map((x) => <button key={x} type="button" aria-pressed={f.interests.includes(x)} className={chipCls(f.interests.includes(x))} onClick={() => toggleIn("interests", x)}>{x}</button>)}
            <AddOption placeholder="Add an interest" onAdd={(v) => void addOption("interest", v)} />
          </div>
        </fieldset>
        <label className={`${label} sm:col-span-2`}>More about him (optional notes)<textarea className={`${input} py-2`} rows={5} value={f.profile_notes} onChange={set("profile_notes")} /></label>
        <label className={label}>Parent's name<input className={input} value={f.parent_name} onChange={set("parent_name")} /></label>
        <label className={label}>Parent's email<input className={input} type="email" value={f.parent_email} onChange={set("parent_email")} /></label>
        <label className={`${label} sm:col-span-2`}>Meet link for every lesson (new lessons use it, and it sits at the top of his dashboard)<input className={input} type="url" value={f.meet_url} onChange={set("meet_url")} placeholder="https://meet.google.com/…" /></label>
        <label className={`${label} sm:col-span-2`}>Lesson emails go to<input className={input} type="email" value={f.notify_email} onChange={set("notify_email")} /></label>
        {f.parent_email && f.notify_email !== f.parent_email && (
          <button type="button" className={`${btnGhost} sm:col-span-2`} onClick={() => setF({ ...f, notify_email: f.parent_email })}>Send lesson emails to {f.parent_email} instead</button>
        )}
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

/** A small "add new" box: type and press Add (or Enter). */
function AddOption({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <span className="inline-flex gap-1">
      <input aria-label={placeholder} className={`${input} mt-0 w-40`} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdd(v); setV(""); } }} />
      <button type="button" className={btnGhost} disabled={!v.trim()} onClick={() => { onAdd(v); setV(""); }}>Add</button>
    </span>
  );
}

/** The games on his dashboard. Nothing shows for him until William has tried a game and sent it. */
function SentGames({ studentId }: { studentId: string }) {
  const [sent, setSent] = useState<string[]>([]);
  const attempts = useGameAttempts(studentId);
  const [err, setErr] = useState<string | null>(null);
  const load = () => supabase.from("student_games").select("game").eq("student_id", studentId)
    .then(({ data }) => setSent(((data as { game: string }[] | null) ?? []).map((g) => g.game)));
  useEffect(() => { void load(); }, [studentId]);
  async function toggle(slug: string) {
    const on = sent.includes(slug);
    setSent(on ? sent.filter((g) => g !== slug) : [...sent, slug]);
    const { error } = on
      ? await supabase.from("student_games").delete().eq("student_id", studentId).eq("game", slug)
      : await supabase.from("student_games").insert({ student_id: studentId, game: slug });
    setErr(error ? "That didn't save. Try again." : null);
    void load();
  }
  return (
    <section className={`${card} mb-4`}>
      <h2 className="font-medium">Games on his dashboard</h2>
      <p className="mb-2 text-sm text-muted-foreground">Try a game yourself first, then press Send. He only sees the games you've sent. Open his attempts to see every go, answer by answer.</p>
      <ul>
        {ARCADE.map((g) => (
          <li key={g.slug} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 text-sm first:border-0">
            <span className="min-w-0 flex-1"><span aria-hidden>{g.emoji}</span> {g.title}<GameTopics slug={g.slug} /></span>
            <span className="flex gap-2">
              <a href={gameUrl(g.slug, { back: `/portal/tutor/${studentId}`, preview: true })} className={btnGhost}>Try it</a>
              <button type="button" className={sent.includes(g.slug) ? btnGhost : btn} aria-pressed={sent.includes(g.slug)} onClick={() => void toggle(g.slug)}>
                {sent.includes(g.slug) ? "Sent ✓ (take back)" : "Send to him"}
              </button>
            </span>
            {attempts && <AttemptsList attempts={attempts[g.slug] ?? []} />}
          </li>
        ))}
      </ul>
      <ErrorNote text={err} />
    </section>
  );
}

/** PhET simulations on his dashboard, sent the same way as games. */
function SentSims({ studentId }: { studentId: string }) {
  const [sent, setSent] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = () => supabase.from("student_sims").select("sim").eq("student_id", studentId)
    .then(({ data }) => setSent(((data as { sim: string }[] | null) ?? []).map((r) => r.sim)));
  useEffect(() => { void load(); }, [studentId]);
  async function toggle(slug: string) {
    const on = sent.includes(slug);
    setSent(on ? sent.filter((x) => x !== slug) : [...sent, slug]);
    const { error } = on
      ? await supabase.from("student_sims").delete().eq("student_id", studentId).eq("sim", slug)
      : await supabase.from("student_sims").insert({ student_id: studentId, sim: slug });
    setErr(error ? "That didn't save. Try again." : null);
    void load();
  }
  return (
    <section className={`${card} mb-4`} aria-label="Simulations on his dashboard">
      <h2 className="font-medium">Simulations on his dashboard</h2>
      <p className="mb-2 text-sm text-muted-foreground">PhET simulations from the University of Colorado. Try one yourself first, then press Send. He only sees the ones you've sent.</p>
      {(["maths", "science"] as const).map((subj) => (
        <div key={subj}>
          <h3 className="mt-3 text-sm font-medium capitalize text-muted-foreground">{subj}</h3>
          <ul>
            {PHET.filter((x) => x.subject === subj).map((x) => (
              <li key={x.slug} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 text-sm first:border-0">
                <span className="min-w-0 flex-1"><span aria-hidden>{subj === "maths" ? "🧮" : "🧪"}</span> {x.title}</span>
                <span className="flex gap-2">
                  <a href={phetUrl(x.slug)} target="_blank" rel="noopener noreferrer" className={btnGhost}>Try it</a>
                  <button type="button" className={sent.includes(x.slug) ? btnGhost : btn} aria-pressed={sent.includes(x.slug)} onClick={() => void toggle(x.slug)}>
                    {sent.includes(x.slug) ? "Sent ✓ (take back)" : "Send to him"}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <ErrorNote text={err} />
    </section>
  );
}

/** Lessons he's done (live lessons and practice runs), newest first, as tiles that open their summary. */
type SessionTile = { id: string; assignment_id: string; practice: boolean; status: string; created_at: string; undone_at: string | null; assignments: { title: string } | null };
function LiveLessons({ studentId }: { studentId: string }) {
  const [rows, setRows] = useState<SessionTile[]>([]);
  const [scores, setScores] = useState<Record<string, { right: number; total: number }>>({});
  const [confirm, setConfirm] = useState<SessionTile | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  async function load() {
    const { data } = await supabase.from("live_sessions").select("id, assignment_id, practice, status, created_at, undone_at, assignments(title)").eq("student_id", studentId).order("created_at", { ascending: false }).limit(40);
    const list = (data as unknown as SessionTile[] | null) ?? [];
    setRows(list);
    if (!list.length) return;
    const { data: log } = await supabase.from("live_answer_log").select("session_id, question_key, correct, at").in("session_id", list.map((r) => r.id)).order("at");
    const last: Record<string, Record<string, boolean | null>> = {};
    for (const a of (log as { session_id: string; question_key: string; correct: boolean | null }[] | null) ?? []) (last[a.session_id] ??= {})[a.question_key] = a.correct;
    setScores(Object.fromEntries(Object.entries(last).map(([sid, m]) => [sid, { right: Object.values(m).filter(Boolean).length, total: Object.keys(m).length }])));
  }
  useEffect(() => { void load(); }, [studentId]);
  async function setUndone(r: SessionTile, undone: boolean) {
    await supabase.from("live_sessions").update({ undone_at: undone ? new Date().toISOString() : null }).eq("id", r.id);
    setConfirm(null);
    await load();
  }
  const shown = rows.filter((r) => !r.undone_at);
  const removed = rows.filter((r) => r.undone_at);
  const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className={`${card} relative mb-4`} aria-label="Lessons done">
      <h2 className="font-medium">Lessons done</h2>
      <p className="mb-2 text-sm text-muted-foreground">{shown.length ? "Tap a lesson for its summary: every answer, your notes and the general notes." : "Nothing yet. Each live lesson and practice run lands here when it ends."}</p>
      {shown.length > 0 && (
        <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
          {shown.map((r, i) => {
            const sc = scores[r.id];
            return (
              <li key={r.id} className="w-[220px] shrink-0 snap-start">
                <div className="flex h-full flex-col rounded-md border border-border bg-background p-3">
                  <Link href={r.status === "live" ? `/tutor/${studentId}/live/${r.assignment_id}` : `/tutor/${studentId}/lesson/${r.id}`} className="block flex-1 !no-underline">
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{r.practice ? when(r.created_at).split(",")[0] : `Lesson ${shown.slice(i).filter((x) => !x.practice).length}`}</span>
                      {r.practice ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Practice run</span> : r.status === "live" ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900">Live now</span> : null}
                    </span>
                    <span className="mt-1 block font-medium text-foreground">{r.assignments?.title ?? "Lesson"}</span>
                    <span className="block text-xs text-muted-foreground">{when(r.created_at)}</span>
                    <span className="mt-2 block text-sm text-foreground">{sc ? `${sc.right} right of ${sc.total} answered` : "No answers yet"}</span>
                  </Link>
                  <button type="button" className="mt-1 min-h-[40px] self-start text-xs text-red-700 underline" onClick={() => setConfirm(r)}>Remove its data</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {removed.length > 0 && (
        <div className="mt-1">
          <button type="button" className="min-h-[40px] text-sm text-muted-foreground underline" aria-expanded={showRemoved} onClick={() => setShowRemoved(!showRemoved)}>Removed ({removed.length})</button>
          {showRemoved && (
            <ul className="mt-1 space-y-1 text-sm">
              {removed.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2">
                  <span className="text-muted-foreground">{r.assignments?.title ?? "Lesson"} · {when(r.created_at)}{r.practice ? " · practice run" : ""}</span>
                  <button type="button" className="text-primary underline" onClick={() => void setUndone(r, false)}>Put back</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {confirm && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-md bg-background/85 p-4" role="alertdialog" aria-modal="true" aria-labelledby="rm-title">
          <div className={`${card} max-w-sm shadow-lg`}>
            <p id="rm-title" className="font-medium">Remove the data from this {confirm.practice ? "practice run" : "lesson"}?</p>
            <p className="mt-1 text-sm text-muted-foreground">Its answers stop counting in his scores and insights, and it leaves this list. Nothing is deleted, so you can put it back from Removed.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className={btnGhost} autoFocus onClick={() => setConfirm(null)}>Keep it</button>
              <button type="button" className={`${btn} !bg-red-700`} onClick={() => void setUndone(confirm, true)}>Remove its data</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
