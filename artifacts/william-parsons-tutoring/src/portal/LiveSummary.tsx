import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, LiveAnswer, LiveMark, LiveNote, LiveSession, Variant } from "./types";
import { btnGhost, card, Loading, Shell } from "./ui";
import type { Question } from "./types";
import { topicByKey } from "./data";
import { Maths } from "./Maths";
import { clock, stamp, useSessionNotes, VARIANT_LABEL, versionOf } from "./live";
import { ReportButton } from "./LessonReport";

type Row = { qid: string; n: number; subject: string; rag: LiveMark["rag"]; keys: string[] };
const RAG_CHIP: Record<string, string> = { red: "bg-red-700 text-white", amber: "bg-amber-400 text-amber-950", green: "bg-emerald-700 text-white" };

/** Everything from one live lesson, organised by question: marks, every answer with its time, notes, and the general notes. */
export function LiveSummary({ studentId, sessionId }: { studentId: string; sessionId: string }) {
  const [s, setS] = useState<LiveSession | null>(null);
  const [w, setW] = useState<Assignment | null>(null);
  const [log, setLog] = useState<LiveAnswer[]>([]);
  const [notes, setNotes] = useState<LiveNote[]>([]);
  const [marks, setMarks] = useState<LiveMark[]>([]);
  const [filter, setFilter] = useState<"all" | "attention">("all");
  const [copied, setCopied] = useState(false);
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "error">("");
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [showUntouched, setShowUntouched] = useState(false);
  const general = useSessionNotes(sessionId);
  const [pupil, setPupil] = useState("him");
  useEffect(() => { supabase.from("profiles").select("display_name").eq("id", studentId).maybeSingle().then(({ data }) => setPupil(((data?.display_name as string | undefined) ?? "him").split(" ")[0])); }, [studentId]);

  /** Notes and marks can be edited here after the lesson; each change saves a moment after you stop typing. */
  function later(key: string, fn: () => PromiseLike<{ error: unknown }>, ms = 600) {
    clearTimeout(timers.current[key]);
    setSaveState("saving");
    timers.current[key] = setTimeout(async () => { const { error } = await fn(); setSaveState(error ? "error" : "saved"); }, ms);
  }
  function editNote(qkey: string, patch: Partial<Pick<LiveNote, "body" | "shared">>) {
    const cur = notes.find((x) => x.question_key === qkey) ?? { session_id: sessionId, question_key: qkey, body: "", shared: false, updated_at: "" };
    const next = { ...cur, ...patch, updated_at: new Date().toISOString() };
    setNotes((list) => [...list.filter((x) => x.question_key !== qkey), next]);
    later(`n:${qkey}`, () => supabase.from("live_notes").upsert({ session_id: sessionId, question_key: qkey, body: next.body, shared: next.shared, updated_at: next.updated_at }), patch.body != null ? 600 : 0);
  }
  function editMark(qid: string, rag: LiveMark["rag"]) {
    setMarks((list) => [...list.filter((m) => m.question_id !== qid), { session_id: sessionId, question_id: qid, rag, updated_at: new Date().toISOString() }]);
    later(`m:${qid}`, async () => {
      const a = await supabase.from("live_marks").upsert({ session_id: sessionId, question_id: qid, rag, updated_at: new Date().toISOString() });
      // A real lesson's marks also count on the question notes, as in the live console.
      if (!a.error && s && !s.practice) return supabase.from("question_notes").upsert({ assignment_id: s.assignment_id, question_id: qid, rag });
      return a;
    }, 0);
  }

  useEffect(() => {
    (async () => {
      const [ss, l, n, m] = await Promise.all([
        supabase.from("live_sessions").select("*").eq("id", sessionId).maybeSingle(),
        supabase.from("live_answer_log").select("*").eq("session_id", sessionId).order("at"),
        supabase.from("live_notes").select("*").eq("session_id", sessionId),
        supabase.from("live_marks").select("*").eq("session_id", sessionId),
      ]);
      setS(ss.data as LiveSession | null);
      setLog((l.data as LiveAnswer[] | null) ?? []);
      setNotes((n.data as LiveNote[] | null) ?? []);
      setMarks((m.data as LiveMark[] | null) ?? []);
      if (ss.data) {
        const a = await supabase.from("assignments").select("*").eq("id", (ss.data as LiveSession).assignment_id).maybeSingle();
        setW(a.data as Assignment | null);
      }
    })();
  }, [sessionId]);

  const rows = useMemo<Row[]>(() => {
    if (!w) return [];
    const touched = new Set([...log.map((a) => a.question_key), ...notes.filter((x) => x.body.trim()).map((x) => x.question_key)].map((k) => k.split(".")[0]).concat(marks.filter((m) => m.rag).map((m) => m.question_id)));
    return w.questions.map((q, i) => ({ q, i })).filter(({ q }) => touched.has(q.id)).map(({ q, i }) => {
      const keys = [...new Set([...log, ...notes].map((x) => x.question_key).filter((k) => k.split(".")[0] === q.id))]
        .sort((a, b) => ["", "steps", "challenge"].indexOf(a.split(".")[1] ?? "") - ["", "steps", "challenge"].indexOf(b.split(".")[1] ?? ""));
      return { qid: q.id, n: i + 1, subject: (q.topic && topicByKey.get(q.topic)?.subject) || "Other", rag: marks.find((m) => m.question_id === q.id)?.rag ?? null, keys };
    });
  }, [w, log, notes, marks]);

  const back = { href: `/tutor/${studentId}`, label: "Back" };
  if (!s || !w) return <Shell back={back}><Loading /></Shell>;

  const lastPerKey = Object.values(Object.fromEntries(log.map((a) => [a.question_key, a])));
  const right = lastPerKey.filter((a) => a.correct).length;
  const mins = s.ended_at ? Math.round((new Date(s.ended_at).getTime() - new Date(s.created_at).getTime()) / 60000) : null;
  const shown = filter === "all" ? rows : rows.filter((r) => r.rag === "red" || r.rag === "amber" || r.keys.some((k) => log.some((a) => a.question_key === k && a.correct === false)));
  const counts = { green: rows.filter((r) => r.rag === "green").length, amber: rows.filter((r) => r.rag === "amber").length, red: rows.filter((r) => r.rag === "red").length };
  const variantOf = (k: string) => (k.split(".")[1] ?? "core") as Variant;

  function asText() {
    const L: string[] = [`${w!.title}, ${s!.practice ? "practice run" : "live lesson"}, ${new Date(s!.created_at).toLocaleString("en-GB")}`, `${right} right of ${lastPerKey.length} answered${mins != null ? `, ${mins} minutes` : ""}`, ""];
    if (general.body.trim()) L.push("General notes:", general.body.trim(), "");
    for (const r of rows) {
      L.push(`Q${r.n}${r.rag ? ` [${r.rag}]` : ""}`);
      for (const k of r.keys) {
        const q = w!.questions.find((x) => x.id === r.qid)!;
        L.push(`  ${VARIANT_LABEL[variantOf(k)]}: ${versionOf(q, variantOf(k)).prompt}`);
        for (const a of log.filter((x) => x.question_key === k)) L.push(`    ${stamp(a.at)} sent ${a.answer} ${a.correct === true ? "(right)" : a.correct === false ? "(wrong)" : ""}${a.ms != null ? ` after ${clock(a.ms)}` : ""}`);
        const nt = notes.find((x) => x.question_key === k);
        if (nt?.body.trim()) L.push(`    Note${nt.shared ? " (shared with him)" : ""}: ${nt.body.trim()}`);
      }
    }
    return L.join("\n");
  }

  return (
    <Shell back={back}>
      <h1 className="text-2xl font-semibold">Lesson summary</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {w.title} · {s.practice ? (s.undone_at ? "Practice run (undone, not on his record)" : "Practice run (on his record)") : "Live lesson"} · {new Date(s.created_at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}{mins != null ? ` · ${mins} min` : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <span className={`${card} py-2`}>{right} right of {lastPerKey.length} answered</span>
        <span className={`${card} py-2`}>🟢 {counts.green} · 🟠 {counts.amber} · 🔴 {counts.red}</span>
        <span className={`${card} py-2`}>{(() => { const c = notes.filter((n) => n.shared && n.body.trim()).length; return `${c} note${c === 1 ? "" : "s"} shared with him`; })()}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} aria-pressed={filter === "attention"} onClick={() => setFilter(filter === "all" ? "attention" : "all")}>{filter === "all" ? "Only what needs work" : "Show everything"}</button>
        <button type="button" className={btnGhost} onClick={async () => { await navigator.clipboard.writeText(asText()); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? "Copied ✓" : "Copy as text"}</button>
        <ReportButton studentId={studentId} s={s} w={w} log={log} notes={notes} general={general.body} />
        <button type="button" className={btnGhost} onClick={() => window.print()}>Print</button>
        <Link href={`/tutor/${studentId}/live/${w.id}`} className={btnGhost}>Back to the live console</Link>
        {s.practice && (
          <button type="button" className={`${btnGhost} ${s.undone_at ? "" : "text-red-700"}`} onClick={async () => {
            const undone_at = s.undone_at ? null : new Date().toISOString();
            const { error } = await supabase.from("live_sessions").update({ undone_at }).eq("id", s.id);
            if (!error) setS({ ...s, undone_at });
          }}>{s.undone_at ? "Put this practice run back on his record" : "Undo this practice run"}</button>
        )}
      </div>
      {s.practice && <p className="mt-2 text-xs text-muted-foreground">{s.undone_at ? "Undone: his scores and insights ignore this run. Nothing was deleted, so you can put it back." : "This run counts in his scores and insights, like a real lesson. Undo takes it off his record."}</p>}

      <section className={`${card} mt-4 print:border-0`}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-medium">General notes <span className="text-xs font-normal text-muted-foreground">{general.shared ? `(shared: at the top of ${pupil}'s lesson page)` : "(only you see these)"}</span></h2>
          <span className="text-xs text-muted-foreground" role="status" aria-live="polite">{[general.state, saveState].includes("saving") ? "Saving…" : [general.state, saveState].includes("error") ? "Didn't save, try again" : [general.state, saveState].includes("saved") ? "Saved ✓" : "Edit any note or mark here"}</span>
        </div>
        <textarea aria-label="General notes" rows={4} value={general.body} onChange={(e) => general.setBody(e.target.value)} placeholder="What to improve, what to change next time, how he was feeling…"
          className="mt-2 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring" />
        {!s.practice && (
          <button type="button" aria-pressed={general.shared} onClick={() => general.setShared(!general.shared)}
            className={`mt-2 inline-flex min-h-[40px] items-center gap-2 rounded-md border px-3 text-sm ${general.shared ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-border bg-card"}`}>
            {general.shared ? `✓ Shared with ${pupil}: tap to take it back` : `Share with ${pupil}`}
          </button>
        )}
      </section>

      <ol className="mt-4 space-y-3">
        {shown.map((r) => {
          const q = w.questions.find((x) => x.id === r.qid)!;
          return (
            <li key={r.qid} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Q{r.n}</span>
                <span className="text-xs text-muted-foreground">{r.subject}</span>
                <span className="ml-auto flex gap-1" role="group" aria-label={`Mark Q${r.n}`}>
                  {(["red", "amber", "green"] as const).map((x) => (
                    <button key={x} type="button" aria-pressed={r.rag === x} onClick={() => editMark(r.qid, r.rag === x ? null : x)}
                      className={`min-h-[36px] rounded-full border px-3 text-xs capitalize ${r.rag === x ? `${RAG_CHIP[x]} border-transparent font-medium` : "border-border bg-card"}`}>{x}</button>
                  ))}
                </span>
              </div>
              {(r.keys.length ? r.keys : [r.qid]).map((k) => {
                const v = versionOf(q, variantOf(k));
                const sends = log.filter((a) => a.question_key === k);
                const nt = notes.find((x) => x.question_key === k);
                return (
                  <div key={k} className="mt-2 border-t border-border pt-2 text-sm">
                    <p><span className="font-medium">{VARIANT_LABEL[variantOf(k)]}:</span> <Maths text={v.prompt} /></p>
                    {sends.length ? (
                      <ol className="mt-1 space-y-0.5">
                        {sends.map((a) => <li key={a.id}><span className="font-mono text-muted-foreground">{stamp(a.at)}</span> sent <span className="font-medium"><Maths text={a.answer} /></span> {a.correct === true ? "✅" : a.correct === false ? "❌" : "(you judge)"}{a.ms != null ? <span className="text-muted-foreground"> after {clock(a.ms)}</span> : null}</li>)}
                      </ol>
                    ) : <p className="text-muted-foreground">No answer sent.</p>}
                    <div className="mt-2">
                      <textarea aria-label={`Note on Q${r.n} ${VARIANT_LABEL[variantOf(k)]}`} rows={2} value={nt?.body ?? ""} onChange={(e) => editNote(k, { body: e.target.value })}
                        placeholder="Add a note…" className="block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring" />
                      {nt?.body.trim() && (
                        <label className="mt-1 flex min-h-[36px] items-center gap-2 text-xs"><input type="checkbox" className="h-4 w-4" checked={nt.shared} onChange={(e) => editNote(k, { shared: e.target.checked })} />Shared with him (he sees it with this question)</label>
                      )}
                    </div>
                  </div>
                );
              })}
            </li>
          );
        })}
      </ol>
      {shown.length === 0 && <p className={`${card} mt-4 text-sm text-muted-foreground`}>Nothing here yet.</p>}
      {(() => {
        const reached = new Set(rows.map((r) => r.qid));
        const rest = w.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => !reached.has(q.id));
        if (!rest.length || filter !== "all") return null;
        return (
          <section className={`${card} mt-3`}>
            <button type="button" className="min-h-[40px] text-sm font-medium" aria-expanded={showUntouched} onClick={() => setShowUntouched(!showUntouched)}>{rest.length} question{rest.length === 1 ? "" : "s"} not reached in this lesson {showUntouched ? "▲" : "▼"}</button>
            {showUntouched && <ol className="mt-1 space-y-1 text-sm">{rest.map(({ q, n }: { q: Question; n: number }) => <li key={q.id}><span className="font-medium">Q{n}</span> <Maths text={q.prompt.split("\n")[0]} /></li>)}</ol>}
          </section>
        );
      })()}
    </Shell>
  );
}
