// A past lesson, for the pupil: William's shared notes at the top, then every question as a tile (first at the top
// left, last at the bottom right). View shows what he answered, how long it took and the right answer; Redo lets him
// try it again, marked on the server so the answer key never reaches his browser.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import type { Assignment, LiveAnswer, LiveNote, LiveSession, Question, ShownVisual, Variant } from "./types";
import { btn, btnGhost, card, Loading, Shell } from "./ui";
import { Maths } from "./Maths";
import { Pic } from "./Pic";
import { Visual } from "./Visual";
import { WidgetInput } from "./Widgets";
import { useHomework } from "./Homework";
import { Link } from "wouter";
import { versionOf, VARIANT_LABEL } from "./live";

const VARIANTS: Variant[] = ["steps", "core", "challenge"];
const keyOf = (qid: string, v: Variant) => (v === "core" ? qid : `${qid}.${v}`);
const secs = (ms: number | null | undefined) => (ms == null ? "" : ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`);
const ord = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

type Status = "first" | "later" | "wrong" | "written" | "together" | "review" | "none";
const TILE: Record<Status, string> = {
  first: "border-emerald-300 bg-emerald-50",
  later: "border-sky-300 bg-sky-50",
  wrong: "border-amber-300 bg-amber-50",
  written: "border-slate-300 bg-slate-50",
  together: "border-slate-300 bg-slate-50",
  review: "border-violet-300 bg-violet-50",
  none: "border-dashed border-slate-300 bg-background",
};
const LABEL: Record<Status, string> = { first: "✓ right first time", later: "✓ got there", wrong: "✗ have another go", written: "✍️ written answer", together: "💬 we did this together", review: "👀 have a look and try it", none: "not reached yet" };

type Sheet = { q: Question; n: number; mode: "view" | "redo"; variant: Variant };

export function PupilLesson({ sessionId, studentId, preview = false }: { sessionId: string; studentId?: string; preview?: boolean }) {
  const [s, setS] = useState<LiveSession | null>(null);
  const [w, setW] = useState<Assignment | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [log, setLog] = useState<LiveAnswer[]>([]);
  const [general, setGeneral] = useState("");
  const [notes, setNotes] = useState<LiveNote[]>([]);
  const [key, setKey] = useState<Record<string, string>>({});
  const [visuals, setVisuals] = useState<Record<string, ShownVisual[]>>({});
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [missing, setMissing] = useState(false);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [items, setItems] = useState<Record<string, string>>({});
  const { items: hw } = useHomework(s?.student_id ?? null, w?.lesson_id ?? null);

  useEffect(() => {
    (async () => {
      const ss = await supabase.from("live_sessions").select("*").eq("id", sessionId).maybeSingle();
      const sess = ss.data as LiveSession | null;
      if (!sess) { setMissing(true); return; }
      setS(sess);
      const [a, l, g, n, k, links, rsp, it] = await Promise.all([
        supabase.from("assignments").select("*").eq("id", sess.assignment_id).maybeSingle(),
        supabase.from("live_answer_log").select("*").eq("session_id", sessionId).order("at"),
        supabase.from("session_notes").select("body, shared").eq("session_id", sessionId).maybeSingle(),
        supabase.from("live_notes").select("*").eq("session_id", sessionId),
        supabase.rpc("lesson_answers", { p_session: sessionId }),
        supabase.from("visual_links").select("question_id, sort_order, visuals(id, title, kind, params)").eq("assignment_id", sess.assignment_id).order("sort_order"),
        supabase.from("live_responses").select("question_key").eq("session_id", sessionId),
        supabase.from("live_summary_items").select("question_id, state").eq("session_id", sessionId),
      ]);
      setShown(new Set(((rsp.data as { question_key: string }[] | null) ?? []).map((r) => r.question_key.split(".")[0])));
      setItems(Object.fromEntries(((it.data as { question_id: string; state: string }[] | null) ?? []).map((r) => [r.question_id, r.state])));
      const work = a.data as Assignment | null;
      setW(work);
      if (work?.lesson_id) supabase.from("lessons").select("title").eq("id", work.lesson_id).maybeSingle().then(({ data }) => setLessonTitle((data?.title as string | undefined) ?? ""));
      setLog((l.data as LiveAnswer[] | null) ?? []);
      const gn = g.data as { body: string; shared: boolean } | null;
      setGeneral(gn?.shared ? gn.body : "");                       // William's preview sees only what's shared, like the pupil
      setNotes(((n.data as LiveNote[] | null) ?? []).filter((x) => x.shared && x.body.trim()));
      setKey((k.data as Record<string, string> | null) ?? {});
      const byQ: Record<string, ShownVisual[]> = {};
      for (const r of (links.data as { question_id: string; visuals: ShownVisual | null }[] | null) ?? []) if (r.visuals) (byQ[r.question_id] ??= []).push(r.visuals);
      setVisuals(byQ);
    })();
  }, [sessionId]);

  const byKey = useMemo(() => {
    const m = new Map<string, LiveAnswer[]>();
    for (const a of log) m.set(a.question_key, [...(m.get(a.question_key) ?? []), a]);
    return m;
  }, [log]);

  const home = preview && studentId ? `/tutor/${studentId}/as` : "/";
  if (missing) return <Shell back={{ href: home, label: "My dashboard" }}><p className={card}>This lesson isn't here. It may have been a practice run.</p></Shell>;
  if (!s || !w) return <Shell back={{ href: home, label: "My dashboard" }}><Loading /></Shell>;

  /** How a question went, looking at every version he answered. */
  function statusOf(q: Question): { status: Status; tries: number; ms: number | null; variants: Variant[] } {
    const variants = VARIANTS.filter((v) => byKey.has(keyOf(q.id, v)));
    if (items[q.id] === "hidden") return { status: "none", tries: 0, ms: null, variants: [] };
    if (!variants.length) return { status: shown.has(q.id) ? "together" : items[q.id] === "added" ? "review" : "none", tries: 0, ms: null, variants };
    const main = variants.includes("core") ? "core" : variants[variants.length - 1];
    const sends = byKey.get(keyOf(q.id, main))!;
    const firstRight = sends.findIndex((a) => a.correct);
    if (sends.every((a) => a.correct == null)) return { status: "written", tries: sends.length, ms: sends[0].ms, variants };
    if (firstRight === 0) return { status: "first", tries: 1, ms: sends[0].ms, variants };
    if (firstRight > 0) return { status: "later", tries: firstRight + 1, ms: sends[firstRight].ms, variants };
    return { status: "wrong", tries: sends.length, ms: sends[0].ms, variants };
  }

  // Only the questions you did together: anything not reached in the lesson stays out of his review.
  const rows = w.questions.map((q, i) => ({ q, n: i + 1, ...statusOf(q) })).filter((r) => r.status !== "none")
    .map((r, i) => ({ ...r, n: i + 1 }));
  const reached = rows;
  const date = new Date(s.created_at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Shell back={{ href: home, label: "My dashboard" }}>
      {preview && <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">This is the lesson page exactly as he sees it. Redo here saves nothing.</p>}
      <p className="text-sm text-muted-foreground">{date}</p>
      <h1 className="text-2xl font-semibold">{lessonTitle || w.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{reached.filter((r) => r.status !== "review").length} questions we did together{reached.some((r) => r.status === "review") ? ` · ${reached.filter((r) => r.status === "review").length} to look over` : ""} · {rows.filter((r) => r.status === "first").length} right first time</p>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
        {general.trim() ? (
          <section className="rounded-md border-l-4 border-primary bg-primary/5 p-4">
            <h2 className="text-sm font-medium">Notes from William</h2>
            <p className="mt-1 whitespace-pre-line text-sm"><Maths text={general.trim()} /></p>
          </section>
        ) : <span />}
        {hw && hw.length > 0 && w.lesson_id && (
          <Link href={preview && studentId ? `/tutor/${studentId}/as/homework/${w.lesson_id}` : `/homework/${w.lesson_id}`}
            className={`flex min-h-[72px] flex-col justify-center rounded-lg border-2 px-5 py-3 !no-underline md:min-w-[14rem] ${hw.every((x) => x.done) ? "border-emerald-400 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
            <span className="font-medium text-foreground">📝 View homework</span>
            <span className="text-sm text-muted-foreground">{hw.filter((x) => x.done).length} of {hw.length} done</span>
          </Link>
        )}
      </div>

      <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {rows.map((r) => (
          <li key={r.q.id} className={`flex flex-col rounded-lg border p-3 ${TILE[r.status]}`}>
            <span className="flex items-baseline justify-between gap-1">
              <span className="font-semibold">Q{r.n}</span>
              {r.ms != null && r.status !== "none" && <span className="text-xs tabular-nums text-muted-foreground">⏱ {secs(r.ms)}</span>}
            </span>
            <span className="mt-1 line-clamp-2 text-sm leading-snug"><Maths text={r.q.prompt.split("\n")[0]} /></span>
            <span className="mt-1 text-xs font-medium">{LABEL[r.status]}{r.status === "later" ? ` on the ${ord(r.tries)} try` : ""}</span>
            <span className="mt-auto flex gap-1.5 pt-2">
              {r.variants.length > 0 && <button type="button" className="min-h-[40px] flex-1 rounded-md border border-border bg-card px-2 text-sm font-medium" onClick={() => setSheet({ q: r.q, n: r.n, mode: "view", variant: r.variants.includes("core") ? "core" : r.variants[r.variants.length - 1] })}>View</button>}
              <button type="button" className="min-h-[40px] flex-1 rounded-md bg-primary px-2 text-sm font-medium text-primary-foreground" onClick={() => setSheet({ q: r.q, n: r.n, mode: "redo", variant: r.variants.includes("core") || !r.variants.length ? "core" : r.variants[r.variants.length - 1] })}>Redo</button>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Green: right first time. Blue: right after another go. Amber: one to try again. Grey: a written answer, or one we talked through. Purple: one to look over and try.</p>

      {sheet && (
        <QuestionSheet sheet={sheet} setSheet={setSheet} assignmentId={w.id} sends={(v) => byKey.get(keyOf(sheet.q.id, v)) ?? []}
          answerOf={(v) => key[keyOf(sheet.q.id, v)]} note={(v) => notes.find((x) => x.question_key === keyOf(sheet.q.id, v))?.body ?? ""}
          visuals={visuals[sheet.q.id] ?? []} answered={(v) => byKey.has(keyOf(sheet.q.id, v))} />
      )}
    </Shell>
  );
}

function QuestionSheet({ sheet, setSheet, assignmentId, sends, answerOf, note, visuals, answered }: {
  sheet: Sheet; setSheet: (s: Sheet | null) => void; assignmentId: string; sends: (v: Variant) => LiveAnswer[];
  answerOf: (v: Variant) => string | undefined; note: (v: Variant) => string; visuals: ShownVisual[]; answered: (v: Variant) => boolean;
}) {
  const { q, n, mode, variant } = sheet;
  const v = versionOf(q, variant);
  const [given, setGiven] = useState("");
  const [result, setResult] = useState<boolean | null | "checking">(null);
  const [hints, setHints] = useState(0);
  const [showVisual, setShowVisual] = useState(false);
  useEffect(() => { setGiven(""); setResult(null); setHints(0); }, [variant, mode]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const versions = VARIANTS.filter((x) => x === "core" || (x === "steps" ? q.steps : q.challenge));
  const list = sends(variant);
  const right = answerOf(variant);

  async function check() {
    if (!given.trim()) return;
    setResult("checking");
    const { data, error } = await supabase.rpc("check_answer", { p_assignment: assignmentId, p_key: keyOf(q.id, variant), p_answer: given });
    setResult(error ? null : (data as boolean | null));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Question ${n}`} onClick={(e) => { if (e.target === e.currentTarget) setSheet(null); }}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-xl bg-background p-5 shadow-xl sm:rounded-xl">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">Q{n}</p>
          <span className="flex gap-1" role="group" aria-label="Mode">
            <button type="button" aria-pressed={mode === "view"} disabled={!VARIANTS.some(answered)} onClick={() => setSheet({ ...sheet, mode: "view" })}
              className={`min-h-[36px] rounded-full border px-3 text-sm disabled:opacity-40 ${mode === "view" ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>View</button>
            <button type="button" aria-pressed={mode === "redo"} onClick={() => setSheet({ ...sheet, mode: "redo" })}
              className={`min-h-[36px] rounded-full border px-3 text-sm ${mode === "redo" ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>Redo</button>
            <button type="button" aria-label="Close" className="ml-1 min-h-[36px] min-w-[36px] rounded-full border border-border text-lg leading-none" onClick={() => setSheet(null)}>×</button>
          </span>
        </div>
        {versions.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Version">
            {versions.map((x) => (
              <button key={x} type="button" aria-pressed={variant === x} onClick={() => setSheet({ ...sheet, variant: x })}
                className={`min-h-[36px] rounded-full border px-3 text-xs ${variant === x ? "border-primary bg-primary/10 font-medium" : "border-border bg-card"}`}>
                {VARIANT_LABEL[x]}{answered(x) ? " ✓" : ""}
              </button>
            ))}
          </div>
        )}

        <p className="mt-3 whitespace-pre-line text-lg font-semibold leading-snug"><Maths text={v.prompt} /></p>
        <Pic spec={v.pic} />

        {mode === "view" ? (
          list.length ? (
            <div className="mt-3 space-y-3">
              {v.type === "choice" && v.options && (
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {v.options.map((o) => {
                    const isRight = right != null && o.trim().toLowerCase() === right.trim().toLowerCase();
                    const picked = list.some((a) => a.answer.trim().toLowerCase() === o.trim().toLowerCase());
                    return <li key={o} className={`rounded-md border px-3 py-2 text-sm ${isRight ? "border-emerald-500 bg-emerald-50 font-medium" : picked ? "border-amber-400 bg-amber-50" : "border-border"}`}><Maths text={o} />{isRight ? " ✓" : picked ? " ✗" : ""}</li>;
                  })}
                </ul>
              )}
              <div>
                <p className="text-sm font-medium">What you answered</p>
                <ol className="mt-1 space-y-1 text-sm">
                  {list.map((a, i) => (
                    <li key={a.id} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-muted-foreground">{ord(i + 1)} try:</span>
                      <span className="font-medium"><Maths text={a.answer} /></span>
                      <span>{a.correct === true ? "✅" : a.correct === false ? "❌" : "✍️"}</span>
                      {a.ms != null && <span className="text-muted-foreground">after {secs(a.ms)}</span>}
                    </li>
                  ))}
                </ol>
              </div>
              {right && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm"><span className="font-medium">Answer:</span> <Maths text={right} /></p>}
              {note(variant).trim() && <p className="rounded-md bg-sky-50 px-3 py-2 text-sm"><span className="font-medium">William:</span> {note(variant).trim()}</p>}
            </div>
          ) : <p className="mt-3 text-sm text-muted-foreground">You didn't answer this version in the lesson. Press Redo to try it.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {v.widget ? (
              <WidgetInput key={`${q.id}.${variant}`} widget={v.widget} value={given} onChange={(x) => { setGiven(x); setResult(null); }} />
            ) : v.type === "choice" && v.options ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {v.options.map((o) => (
                  <button key={o} type="button" onClick={() => { setGiven(o); setResult(null); }}
                    className={`min-h-[48px] rounded-md border px-3 py-2 text-left text-sm ${given === o ? "border-primary bg-primary/10 font-medium" : "border-border bg-card hover:border-ring"}`}><Maths text={o} /></button>
                ))}
              </div>
            ) : (
              <input aria-label="Your answer" value={given} onChange={(e) => { setGiven(e.target.value); setResult(null); }} onKeyDown={(e) => { if (e.key === "Enter") void check(); }}
                inputMode={v.type === "number" ? "decimal" : "text"} className="block min-h-[48px] w-full rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring" placeholder="Your answer" />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={btn} disabled={!given.trim() || result === "checking"} onClick={() => void check()}>Check</button>
              {v.hints && hints < v.hints.length && <button type="button" className={btnGhost} onClick={() => setHints(hints + 1)}>Hint {hints + 1}</button>}
              {result === true && <span className="text-2xl" role="status" aria-label="Right">✅</span>}
              {result === false && <span className="text-2xl" role="status" aria-label="Not quite">❌ <span className="text-sm">Not quite, try again!</span></span>}
              {result === null && given && false}
            </div>
            {v.hints?.slice(0, hints).map((h, i) => <p key={i} className="rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sm"><span className="font-medium">Hint {i + 1}:</span> <Maths text={h} /></p>)}
            {v.type === "text" && !v.widget && <p className="text-xs text-muted-foreground">Written answers are marked by William, so Check may not be able to tell.</p>}
          </div>
        )}

        {visuals.length > 0 && (
          <div className="mt-4">
            <button type="button" className={btnGhost} aria-expanded={showVisual} onClick={() => setShowVisual(!showVisual)}>{showVisual ? "Hide visual" : "Show visual"}</button>
            {showVisual && visuals.map((x, i) => <div key={x.id ?? i} className="mt-3"><Visual kind={x.kind} params={x.params} title={x.title} reveal readOnly /></div>)}
          </div>
        )}
      </div>
    </div>
  );
}
