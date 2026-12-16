// Homework packs, set per lesson: a mix of question packs, games and simulations.
// A question pack ticks itself when he finishes it, a game when he finishes a round after it was set,
// a simulation when he presses "I've done it". William sees every attempt (games and packs) in the Work tab.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, HomeworkItem, Lesson } from "./types";
import { ARCADE, PHET, gameUrl, phetUrl } from "./data";
import { btn, btnGhost, card, ErrorNote, input, Loading, Shell } from "./ui";

export type HomeworkState = HomeworkItem & { done: boolean; tries: number; href: string | null };

/** A lesson's homework (or all of it when lessonId is null), with whether each piece is done and how many goes he's had. */
export function useHomework(studentId: string | null, lessonId: string | null, opts: { back?: string; preview?: boolean; taskHref?: (id: string) => string } = {}) {
  const [items, setItems] = useState<HomeworkState[] | null>(null);
  async function load() {
    if (!studentId) return;
    let q = supabase.from("homework_items").select("*").eq("student_id", studentId).order("position");
    if (lessonId) q = q.eq("lesson_id", lessonId);
    const { data } = await q;
    const list = (data as HomeworkItem[] | null) ?? [];
    const packIds = list.filter((x) => x.kind === "questions").map((x) => x.ref);
    const games = [...new Set(list.filter((x) => x.kind === "game").map((x) => x.ref))];
    const [packs, tries, rounds] = await Promise.all([
      packIds.length ? supabase.from("assignments").select("id, status").in("id", packIds) : Promise.resolve({ data: [] }),
      packIds.length ? supabase.from("attempts").select("assignment_id, finished_at").in("assignment_id", packIds) : Promise.resolve({ data: [] }),
      games.length ? supabase.from("game_rounds").select("game, created_at, finished").eq("student_id", studentId).in("game", games) : Promise.resolve({ data: [] }),
    ]);
    const st = new Map(((packs.data as { id: string; status: string }[] | null) ?? []).map((a) => [a.id, a.status]));
    const at = (tries.data as { assignment_id: string; finished_at: string | null }[] | null) ?? [];
    const rd = (rounds.data as { game: string; created_at: string; finished: boolean | null }[] | null) ?? [];
    setItems(list.map((x) => {
      if (x.kind === "questions") {
        const n = at.filter((a) => a.assignment_id === x.ref && a.finished_at).length;
        return { ...x, done: st.get(x.ref) === "done" || n > 0, tries: n, href: opts.taskHref ? opts.taskHref(x.ref) : null };
      }
      if (x.kind === "game") {
        const mine = rd.filter((r) => r.game === x.ref && r.created_at >= x.created_at);
        return { ...x, done: mine.some((r) => r.finished !== false), tries: mine.length, href: gameUrl(x.ref, { back: opts.back, preview: opts.preview }) };
      }
      return { ...x, done: !!x.done_at, tries: x.done_at ? 1 : 0, href: phetUrl(x.ref) };
    }));
  }
  useEffect(() => { void load(); }, [studentId, lessonId]);
  return { items, reload: load };
}

const ICON: Record<HomeworkItem["kind"], string> = { questions: "✏️", game: "🎮", sim: "🔬" };
const KIND_NAME: Record<HomeworkItem["kind"], string> = { questions: "Question pack", game: "Game", sim: "Simulation" };

// ---------------- William's side: set a lesson's homework ----------------

export function HomeworkSetter({ studentId, lessons, renderPackForm }: { studentId: string; lessons: Lesson[]; renderPackForm: (lessonId: string, done: () => Promise<void>) => React.ReactNode }) {
  const usable = lessons.filter((l) => l.status !== "cancelled");
  const now = new Date().toISOString();
  const lastPast = [...usable].reverse().find((l) => l.starts_at <= now);
  const [lessonId, setLessonId] = useState<string>(lastPast?.id ?? usable[0]?.id ?? "");
  const { items, reload } = useHomework(studentId, lessonId || null);
  const [adding, setAdding] = useState<"" | "questions" | "game" | "sim">("");
  const [pick, setPick] = useState("");
  const [err, setErr] = useState<string | null>(null);
  if (!usable.length) return null;

  async function addRef(kind: "game" | "sim", ref: string) {
    const title = kind === "game" ? ARCADE.find((g) => g.slug === ref)?.title ?? ref : PHET.find((p) => p.slug === ref)?.title ?? ref;
    const { error } = await supabase.from("homework_items").insert({ student_id: studentId, lesson_id: lessonId, kind, ref, title, position: items?.length ?? 0 });
    setErr(error ? error.message : null);
    // A game set as homework also appears in his games row, so he can find it again.
    if (!error && kind === "game") await supabase.from("student_games").upsert({ student_id: studentId, game: ref });
    setAdding(""); setPick(""); await reload();
  }
  async function remove(it: HomeworkState) {
    const { error } = await supabase.from("homework_items").delete().eq("id", it.id);
    setErr(error ? error.message : null); await reload();
  }
  const lesson = usable.find((l) => l.id === lessonId);
  return (
    <section className={`${card} mb-4`} aria-label="Homework">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-medium">Homework</h2>
        <label className="text-sm">For <select className={`${input} mt-0 inline-block w-auto`} value={lessonId} onChange={(e) => { setLessonId(e.target.value); setAdding(""); }}>
          {usable.map((l) => <option key={l.id} value={l.id}>{l.title}{l.status === "draft" ? " (draft)" : ""}</option>)}
        </select></label>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Mix question packs, games and simulations. He sees them on his dashboard and on {lesson?.title.split(":")[0] ?? "the lesson"}'s page; each turns green with a tick when it's done, and every attempt shows here.</p>
      {!items ? <Loading /> : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <li key={it.id} className={`flex flex-col rounded-lg border p-3 text-sm ${it.done ? "border-emerald-300 bg-emerald-50" : "border-border bg-background"}`}>
              <span className="flex items-start justify-between gap-2"><span><span aria-hidden className="mr-1">{ICON[it.kind]}</span><span className="font-medium">{it.title}</span></span>{it.done && <span className="text-emerald-700" aria-label="done">✓</span>}</span>
              <span className="text-xs text-muted-foreground">{KIND_NAME[it.kind]} · {it.kind === "sim" ? (it.done ? "he's marked it done" : "not done yet") : `${it.tries} ${it.tries === 1 ? "go" : "goes"}${it.done ? "" : " so far"}`}</span>
              <span className="mt-2 flex gap-2">
                {it.kind === "questions" && <Link href={`/tutor/${studentId}/teach/${it.ref}`} className={`${btnGhost} min-h-[36px] px-3 text-xs`}>See his answers</Link>}
                {it.kind === "questions" && <Link href={`/tutor/${studentId}/edit/${it.ref}`} className={`${btnGhost} min-h-[36px] px-3 text-xs`}>Edit questions</Link>}
                {it.kind === "game" && <a href={gameUrl(it.ref, { back: `/portal/tutor/${studentId}`, preview: true })} className={`${btnGhost} min-h-[36px] px-3 text-xs`}>Try it</a>}
                <button type="button" className="min-h-[36px] text-xs text-red-700 underline" onClick={() => void remove(it)}>Take off</button>
              </span>
            </li>
          ))}
          {!items.length && <li className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">No homework for this lesson yet.</li>}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {(["questions", "game", "sim"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={adding === k} className={adding === k ? btn : btnGhost} onClick={() => { setAdding(adding === k ? "" : k); setPick(""); }}>+ {KIND_NAME[k]}</button>
        ))}
      </div>
      {adding === "questions" && <div className="mt-2">{renderPackForm(lessonId, async () => { setAdding(""); await reload(); })}</div>}
      {(adding === "game" || adding === "sim") && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(adding === "game" ? ARCADE.map((g) => ({ slug: g.slug, title: `${g.emoji} ${g.title}`, sub: g.topics })) : PHET.map((p) => ({ slug: p.slug, title: p.title, sub: (p.topics ?? []).join(", ") }))).map((x) => (
            <button key={x.slug} type="button" onClick={() => { setPick(x.slug); void addRef(adding, x.slug); }} disabled={!!pick}
              className="flex min-h-[56px] flex-col items-start rounded-lg border border-border bg-card p-2 text-left text-sm hover:border-ring disabled:opacity-50">
              <span className="font-medium">{x.title}</span><span className="text-xs text-muted-foreground">{x.sub}</span>
            </button>
          ))}
        </div>
      )}
      <ErrorNote text={err} />
    </section>
  );
}

// ---------------- His side ----------------

/** On his dashboard: one card per lesson that has homework, with how much is done. */
export function HomeworkSection({ studentId, lessons, preview }: { studentId: string; lessons: Lesson[]; preview: boolean }) {
  const { items } = useHomework(studentId, null);
  if (!items || !items.length) return null;
  const by = lessons.filter((l) => items.some((x) => x.lesson_id === l.id));
  const href = (lid: string) => (preview ? `/tutor/${studentId}/as/homework/${lid}` : `/homework/${lid}`);
  return (
    <section className="mt-6">
      <h2 className="mb-2 font-medium">Homework</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {by.map((l) => {
          const mine = items.filter((x) => x.lesson_id === l.id), done = mine.filter((x) => x.done).length, all = done === mine.length;
          return (
            <li key={l.id}>
              <Link href={href(l.id)} className={`flex min-h-[72px] flex-col rounded-lg border p-4 !no-underline hover:border-ring ${all ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
                <span className="flex justify-between gap-2"><span className="font-medium text-foreground">{l.title.split(":")[0]} homework</span><span aria-hidden>{all ? "✅" : "📝"}</span></span>
                <span className="text-sm text-muted-foreground">{done} of {mine.length} done{all ? ". Brilliant!" : ""}</span>
                <span className="mt-1 h-2 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-emerald-500" style={{ width: `${(done / mine.length) * 100}%` }} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A lesson's homework as tiles he works through. */
export function PupilHomework({ lessonId, studentId, preview = false }: { lessonId: string; studentId: string; preview?: boolean }) {
  const back = preview ? `/portal/tutor/${studentId}/as/homework/${lessonId}` : `/portal/homework/${lessonId}`;
  const { items, reload } = useHomework(studentId, lessonId, { back, preview, taskHref: (id) => (preview ? `/tutor/${studentId}/as/task/${id}` : `/task/${id}`) });
  const [lesson, setLesson] = useState<Lesson | null>(null);
  useEffect(() => { supabase.from("lessons").select("*").eq("id", lessonId).maybeSingle().then(({ data }) => setLesson(data as Lesson | null)); }, [lessonId]);
  const home = preview ? `/tutor/${studentId}/as` : "/";
  async function simDone(it: HomeworkState) {
    if (preview) return;
    await supabase.rpc("homework_done", { p_item: it.id, p_done: !it.done });
    await reload();
  }
  if (!items) return <Shell back={{ href: home, label: "My dashboard" }}><Loading /></Shell>;
  const done = items.filter((x) => x.done).length;
  return (
    <Shell back={{ href: home, label: "My dashboard" }}>
      <h1 className="text-2xl font-semibold">{lesson ? `${lesson.title.split(":")[0]} homework` : "Homework"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{done} of {items.length} done. Tap a tile to start; you can always have another go.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => {
          const body = (
            <>
              <span className="flex items-start justify-between gap-2"><span className="text-2xl" aria-hidden>{ICON[it.kind]}</span>{it.done && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-sm font-semibold text-white">✓ Done</span>}</span>
              <span className="mt-1 font-medium text-foreground">{it.title}</span>
              <span className="text-xs text-muted-foreground">{KIND_NAME[it.kind]}{it.tries > 1 && it.kind !== "sim" ? ` · ${it.tries} goes` : ""}</span>
            </>
          );
          const tile = `flex min-h-[120px] flex-col rounded-lg border-2 p-4 ${it.done ? "border-emerald-400 bg-emerald-50" : "border-border bg-card hover:border-ring"}`;
          return (
            <li key={it.id}>
              {it.kind === "questions" && it.href ? <Link href={it.href} className={`${tile} !no-underline`}>{body}<span className="mt-auto pt-2 text-sm text-primary">{it.done ? "Have another go →" : "Start →"}</span></Link>
                : it.kind === "game" && it.href ? <a href={it.href} className={`${tile} !no-underline`}>{body}<span className="mt-auto pt-2 text-sm text-primary">{it.done ? "Play again →" : "Play →"}</span></a>
                : (
                  <div className={tile}>
                    {body}
                    <span className="mt-auto flex flex-wrap gap-2 pt-2">
                      <a href={it.href ?? "#"} target="_blank" rel="noopener noreferrer" className={`${btnGhost} min-h-[40px] px-3`}>Open it</a>
                      <button type="button" className={it.done ? `${btnGhost} min-h-[40px] px-3` : `${btn} min-h-[40px] px-3`} onClick={() => void simDone(it)}>{it.done ? "Not done yet" : "I've done it"}</button>
                    </span>
                  </div>
                )}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

export type { Assignment };
