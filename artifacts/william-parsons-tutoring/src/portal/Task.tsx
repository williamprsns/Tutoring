import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Attempt, QuestionNote } from "./types";
import { btn, btnGhost, card, ErrorNote, input, Loading, Shell } from "./ui";
import { Pic } from "./Pic";

/** Marks answers the same way the server's submit_attempt does (used in the tutor's preview). */
function markLocal(w: Assignment, key: Record<string, string>, answers: Record<string, string>) {
  let score = 0, max = 0;
  const marked: NonNullable<Attempt["marked"]> = {};
  const norm = (t: string) => t.trim().replace(/\s+/g, " ").toLowerCase();
  for (const q of w.questions) {
    const marks = q.marks ?? 1; max += marks;
    const given = (answers[q.id] ?? "").trim(), correct = (key[q.id] ?? "").trim();
    let ok: boolean | null;
    if (!correct) ok = null;
    else if (q.type === "number") { const g = Number(given.replace(/,/g, "")), c = Number(correct.replace(/,/g, "")); ok = given !== "" && !Number.isNaN(g) && Math.abs(g - c) < 0.0001; }
    else ok = norm(given) === norm(correct);
    if (ok) score += marks;
    marked[q.id] = { correct: ok, answer: correct };
  }
  return { score, max, marked };
}

export function Task({ id, studentId, preview = false }: { id: string; studentId?: string; preview?: boolean }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [last, setLast] = useState<Attempt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("assignments").select("*").eq("id", id).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    supabase.from("attempts").select("*").eq("assignment_id", id).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(1)
      .then(({ data }) => setLast(((data as Attempt[] | null) ?? [])[0] ?? null));
  }, [id]);

  const back = preview ? { href: `/tutor/${studentId}/as`, label: "His dashboard" } : { href: "/", label: "My dashboard" };
  const note = preview ? <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">Preview: this works exactly as it does for him, but nothing is saved.</p> : null;
  if (!w) return <Shell back={back}><Loading /></Shell>;

  if (w.kind === "timed_test" || w.kind === "practice") {
    return <Shell title={w.title} back={back}>{note}<Quiz w={w} last={preview ? null : last} onDone={setLast} preview={preview} homeHref={back.href} /></Shell>;
  }

  async function finish() {
    if (preview) { setW({ ...w!, status: "done" }); return; }
    const { error: e } = await supabase.rpc("complete_assignment", { p_assignment: w!.id });
    if (e) { setError("Couldn't save that. Try again."); return; }
    setW({ ...w!, status: "done" });
  }

  return (
    <Shell title={w.title} back={back}>
      {note}
      {w.instructions && <p className="mb-3 whitespace-pre-line">{w.instructions}</p>}
      {(w.kind === "simulation" || w.kind === "game") && w.url && (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <iframe src={w.url} title={w.title} className="aspect-[4/3] w-full" allowFullScreen />
        </div>
      )}
      {w.url && <a href={w.url} target="_blank" rel="noopener noreferrer" className={`${btnGhost} mt-3`}>Open in a new tab</a>}
      {w.source && <p className="mt-2 text-xs text-muted-foreground">{w.source}</p>}
      <div className="mt-4">
        {w.status === "done" ? <p className="text-primary">Done! +{w.points} points.</p>
          : <button type="button" className={btn} onClick={finish}>I've finished this</button>}
        <ErrorNote text={error} />
      </div>
    </Shell>
  );
}

function Quiz({ w, last, onDone, preview = false, homeHref }: { w: Assignment; last: Attempt | null; onDone: (a: Attempt) => void; preview?: boolean; homeHref: string }) {
  const [attempt, setAttempt] = useState<{ id: string; started: number } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [left, setLeft] = useState<number | null>(null);
  const [result, setResult] = useState<{ score: number; max: number; marked: Attempt["marked"] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, QuestionNote>>({});
  const [confirming, setConfirming] = useState(false);
  const submitting = useRef(false);
  const key = `wp-answers-${w.id}`;
  // Time on each question: whenever he touches a question, the time since his last touch is added to it.
  const timings = useRef<Record<string, number>>({});
  const lastTouch = useRef<{ qid: string | null; at: number }>({ qid: null, at: Date.now() });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  function touch(qid: string) {
    const now = Date.now();
    const gap = Math.min(now - lastTouch.current.at, 5 * 60000); // cap idle gaps at 5 minutes
    const credit = lastTouch.current.qid ?? qid;
    timings.current[credit] = (timings.current[credit] ?? 0) + gap;
    lastTouch.current = { qid, at: now };
  }

  // Save progress to the server a moment after each change, so William can see it live in a lesson.
  function queueSave() {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (attemptRef.current && !preview) void supabase.rpc("save_attempt_progress", { p_attempt: attemptRef.current, p_answers: answersRef.current, p_timings: timings.current });
    }, 1200);
  }
  const attemptRef = useRef<string | null>(null);

  async function start() {
    setError(null);
    if (preview) {
      attemptRef.current = null;
      setAttempt({ id: "preview", started: Date.now() });
      lastTouch.current = { qid: null, at: Date.now() };
      timings.current = {};
      setAnswers({});
      return;
    }
    const { data, error: e } = await supabase.rpc("start_attempt", { p_assignment: w.id });
    const row = (data as { attempt_id: string; started_at: string }[] | null)?.[0];
    if (e || !row) { setError("Couldn't start. Try again."); return; }
    attemptRef.current = row.attempt_id;
    setAttempt({ id: row.attempt_id, started: +new Date(row.started_at) });
    lastTouch.current = { qid: null, at: Date.now() };
    // Carry on from what was saved on the server (another device) and on this device.
    const { data: saved } = await supabase.from("attempts").select("answers, timings").eq("id", row.attempt_id).maybeSingle();
    timings.current = { ...((saved?.timings as Record<string, number>) ?? {}) };
    let local: Record<string, string> = {};
    try { local = JSON.parse(localStorage.getItem(key) ?? "{}"); } catch { /* fresh start */ }
    setAnswers({ ...((saved?.answers as Record<string, string>) ?? {}), ...local });
  }

  async function submit() {
    if (!attempt || submitting.current) return;
    submitting.current = true;
    clearTimeout(saveTimer.current);
    if (lastTouch.current.qid) touch(lastTouch.current.qid);
    if (preview) {
      const { data: k } = await supabase.from("assignment_keys").select("answers").eq("assignment_id", w.id).maybeSingle();
      const m = markLocal(w, (k?.answers as Record<string, string>) ?? {}, answers);
      submitting.current = false;
      setResult({ score: m.score, max: m.max, marked: m.marked });
      return;
    }
    const { data, error: e } = await supabase.rpc("submit_attempt", { p_attempt: attempt.id, p_answers: answers, p_timings: timings.current });
    submitting.current = false;
    const row = (data as { score: number; max_score: number; marked: Attempt["marked"] }[] | null)?.[0];
    if (e || !row) { setError("Couldn't hand it in. Check your internet and press Hand in again."); return; }
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    setResult({ score: row.score, max: row.max_score, marked: row.marked });
    supabase.from("question_notes").select("*").eq("assignment_id", w.id).then(({ data: n }) =>
      setNotes(Object.fromEntries(((n as QuestionNote[] | null) ?? []).map((x) => [x.question_id, x]))));
    onDone({ ...(last ?? ({} as Attempt)), id: attempt.id, score: row.score, max_score: row.max_score, marked: row.marked, answers, finished_at: new Date().toISOString() });
  }

  // Countdown, based on when the attempt started on the server, so a reload doesn't reset it.
  useEffect(() => {
    if (!attempt || !w.time_limit_seconds || result) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil(w.time_limit_seconds! - (Date.now() - attempt.started) / 1000));
      setLeft(s);
      if (s === 0) void submit();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [attempt, result]);

  function answer(qid: string, v: string) {
    touch(qid);
    const next = { ...answers, [qid]: v };
    setAnswers(next);
    if (!preview) { try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ } }
    queueSave();
  }

  if (result) {
    const pct = result.max ? Math.round((result.score / result.max) * 100) : 0;
    return (
      <div>
        <div className={`${card} text-center`}>
          <p className="text-4xl font-semibold">{result.score}/{result.max}</p>
          <p className="mt-1 text-muted-foreground">{pct >= 90 ? "Brilliant!" : pct >= 70 ? "Great work!" : pct >= 50 ? "Good effort. Let's look at the tricky ones." : "Those were hard. We'll go through them together."} +{w.points + result.score} points</p>
        </div>
        <ol className="mt-4 space-y-2">
          {w.questions.map((q, i) => {
            const m = result.marked?.[q.id];
            return (
              <li key={q.id} className={card}>
                <p className="whitespace-pre-line text-sm">{i + 1}. {q.prompt}</p>
                <Pic spec={q.pic} className="max-h-24 w-auto" />
                <p className="mt-1 text-sm">Your answer: {answers[q.id] || "(blank)"} {m?.correct === true ? "✅" : m?.correct === false ? `❌ The answer is ${m.answer}` : "(William will mark this)"}</p>
                {notes[q.id]?.note && <p className="mt-2 rounded-md bg-background px-3 py-2 text-sm"><span className="font-medium">William: </span>{notes[q.id].note}</p>}
              </li>
            );
          })}
        </ol>
        <Link href={homeHref} className={`${btn} mt-4`}>{preview ? "Back to his dashboard" : "Back to my dashboard"}</Link>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className={card}>
        {w.instructions && <p className="mb-2 whitespace-pre-line">{w.instructions}</p>}
        <p className="text-sm text-muted-foreground">{w.questions.length} questions{w.time_limit_seconds ? ` · ${Math.round(w.time_limit_seconds / 60)} minutes. The timer starts when you press Start and keeps going if you leave the page.` : ". No time limit."}</p>
        {last && last.max_score != null && <p className="mt-2 text-sm">Last time: {last.score}/{last.max_score}</p>}
        <button type="button" className={`${btn} mt-4`} onClick={start}>{w.status === "in_progress" ? "Carry on" : "Start"}</button>
        <ErrorNote text={error} />
      </div>
    );
  }

  const done = w.questions.filter((q) => (answers[q.id] ?? "").trim()).length;
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between border-b border-border bg-background px-4 py-2">
        <span className="text-sm text-muted-foreground">{done}/{w.questions.length} answered</span>
        {left != null && (
          <span className={`font-mono text-lg font-semibold ${left <= 60 ? "text-red-700" : ""}`} aria-live={left <= 60 && left % 15 === 0 ? "polite" : "off"}>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      <ol className="space-y-3">
        {w.questions.map((q, i) => (
          <li key={q.id} className={card}>
            <p className="whitespace-pre-line">{i + 1}. {q.prompt}{q.marks && q.marks > 1 ? <span className="text-sm text-muted-foreground"> ({q.marks} marks)</span> : null}</p>
            {q.image && <img src={q.image} alt="" className="mt-2 max-h-64 rounded" />}
            <Pic spec={q.pic} />
            {q.type === "choice" && q.options ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Question ${i + 1}`}>
                {q.options.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={answers[q.id] === o} onClick={() => answer(q.id, o)}
                    className={`min-h-[44px] rounded-md border px-3 text-left ${answers[q.id] === o ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{o}</button>
                ))}
              </div>
            ) : (
              <input aria-label={`Answer to question ${i + 1}`} className={input} inputMode={q.type === "number" ? "decimal" : "text"} value={answers[q.id] ?? ""} onFocus={() => touch(q.id)} onChange={(e) => answer(q.id, e.target.value)} />
            )}
          </li>
        ))}
      </ol>
      {/* An in-page check instead of a pop-up: clearer for him, and it works in every browser */}
      {confirming ? (
        <div className={`${card} mt-4 border-amber-300 bg-amber-50`} role="alert">
          <p className="text-sm">You've left {w.questions.length - done} blank. Have a go at them first, even a guess helps.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" className={btnGhost} onClick={() => setConfirming(false)}>Keep going</button>
            <button type="button" className={btn} onClick={() => { setConfirming(false); void submit(); }}>Hand in anyway</button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${btn} mt-4 w-full`} onClick={() => { if (done < w.questions.length) { setConfirming(true); return; } void submit(); }}>Hand in</button>
      )}
      <ErrorNote text={error} />
    </div>
  );
}
