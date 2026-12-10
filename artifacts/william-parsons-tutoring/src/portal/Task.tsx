import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Attempt } from "./types";
import { btn, btnGhost, card, ErrorNote, input, Loading, Shell } from "./ui";

export function Task({ id }: { id: string }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [last, setLast] = useState<Attempt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("assignments").select("*").eq("id", id).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    supabase.from("attempts").select("*").eq("assignment_id", id).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(1)
      .then(({ data }) => setLast(((data as Attempt[] | null) ?? [])[0] ?? null));
  }, [id]);

  if (!w) return <Shell back={{ href: "/", label: "My dashboard" }}><Loading /></Shell>;
  const back = { href: "/", label: "My dashboard" };

  if (w.kind === "timed_test" || w.kind === "practice") {
    return <Shell title={w.title} back={back}><Quiz w={w} last={last} onDone={setLast} /></Shell>;
  }

  async function finish() {
    const { error: e } = await supabase.rpc("complete_assignment", { p_assignment: w!.id });
    if (e) { setError("Couldn't save that. Try again."); return; }
    setW({ ...w!, status: "done" });
  }

  return (
    <Shell title={w.title} back={back}>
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

function Quiz({ w, last, onDone }: { w: Assignment; last: Attempt | null; onDone: (a: Attempt) => void }) {
  const [attempt, setAttempt] = useState<{ id: string; started: number } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [left, setLeft] = useState<number | null>(null);
  const [result, setResult] = useState<{ score: number; max: number; marked: Attempt["marked"] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const key = `wp-answers-${w.id}`;

  async function start() {
    setError(null);
    const { data, error: e } = await supabase.rpc("start_attempt", { p_assignment: w.id });
    const row = (data as { attempt_id: string; started_at: string }[] | null)?.[0];
    if (e || !row) { setError("Couldn't start. Try again."); return; }
    setAttempt({ id: row.attempt_id, started: +new Date(row.started_at) });
    try { setAnswers(JSON.parse(localStorage.getItem(key) ?? "{}")); } catch { /* fresh start */ }
  }

  async function submit() {
    if (!attempt || submitting.current) return;
    submitting.current = true;
    const { data, error: e } = await supabase.rpc("submit_attempt", { p_attempt: attempt.id, p_answers: answers });
    submitting.current = false;
    const row = (data as { score: number; max_score: number; marked: Attempt["marked"] }[] | null)?.[0];
    if (e || !row) { setError("Couldn't hand it in. Check your internet and press Hand in again."); return; }
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    setResult({ score: row.score, max: row.max_score, marked: row.marked });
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
    const next = { ...answers, [qid]: v };
    setAnswers(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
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
                <p className="mt-1 text-sm">Your answer: {answers[q.id] || "(blank)"} {m?.correct === true ? "✅" : m?.correct === false ? `❌ The answer is ${m.answer}` : "(William will mark this)"}</p>
              </li>
            );
          })}
        </ol>
        <Link href="/" className={`${btn} mt-4`}>Back to my dashboard</Link>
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
            {q.type === "choice" && q.options ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Question ${i + 1}`}>
                {q.options.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={answers[q.id] === o} onClick={() => answer(q.id, o)}
                    className={`min-h-[44px] rounded-md border px-3 text-left ${answers[q.id] === o ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{o}</button>
                ))}
              </div>
            ) : (
              <input aria-label={`Answer to question ${i + 1}`} className={input} inputMode={q.type === "number" ? "decimal" : "text"} value={answers[q.id] ?? ""} onChange={(e) => answer(q.id, e.target.value)} />
            )}
          </li>
        ))}
      </ol>
      <button type="button" className={`${btn} mt-4 w-full`} onClick={() => { if (done < w.questions.length && !window.confirm(`${w.questions.length - done} not answered yet. Hand in anyway?`)) return; void submit(); }}>Hand in</button>
      <ErrorNote text={error} />
    </div>
  );
}
