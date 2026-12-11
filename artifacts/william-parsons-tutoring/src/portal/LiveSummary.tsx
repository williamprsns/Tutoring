import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, LiveAnswer, LiveMark, LiveNote, LiveSession, Variant } from "./types";
import { btnGhost, card, Loading, Shell } from "./ui";
import { topicByKey } from "./data";
import { Maths } from "./Maths";
import { clock, stamp, VARIANT_LABEL, versionOf } from "./live";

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
    if (s!.general_notes.trim()) L.push("General notes:", s!.general_notes.trim(), "");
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

      <section className={`${card} mt-4`}>
        <h2 className="font-medium">General notes</h2>
        <p className="mt-1 whitespace-pre-line text-sm">{s.general_notes.trim() || <span className="text-muted-foreground">None written.</span>}</p>
      </section>

      <ol className="mt-4 space-y-3">
        {shown.map((r) => {
          const q = w.questions.find((x) => x.id === r.qid)!;
          return (
            <li key={r.qid} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Q{r.n}</span>
                <span className="text-xs text-muted-foreground">{r.subject}</span>
                {r.rag && <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${RAG_CHIP[r.rag]}`}>{r.rag}</span>}
              </div>
              {r.keys.map((k) => {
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
                    {nt?.body.trim() && <p className="mt-1 whitespace-pre-line rounded bg-background p-2"><span className="text-xs font-medium">{nt.shared ? "Note, shared with him" : "Note, only you"}:</span> <Maths text={nt.body} /></p>}
                  </div>
                );
              })}
            </li>
          );
        })}
      </ol>
      {shown.length === 0 && <p className={`${card} mt-4 text-sm text-muted-foreground`}>Nothing here yet.</p>}
    </Shell>
  );
}
