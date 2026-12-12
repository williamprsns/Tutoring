import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { Assignment, Attempt, QuestionNote } from "./types";
import { Link } from "wouter";
import { btnGhost, card, Loading, Shell } from "./ui";
import { topicTitle } from "./data";
import { Pic } from "./Pic";

type Rag = "red" | "amber" | "green";
const RAG_STYLE: Record<Rag, string> = {
  red: "border-red-400 bg-red-50", amber: "border-amber-400 bg-amber-50", green: "border-emerald-400 bg-emerald-50",
};
// Selected-button colours chosen for at least 4.5:1 contrast with their text.
const RAG_BTN: Record<Rag, string> = { red: "bg-red-700 text-white", amber: "bg-amber-400 text-amber-950", green: "bg-emerald-700 text-white" };

const secs = (ms?: number) => (ms == null ? null : ms < 60000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`);

/**
 * The tutor's side of a test or practice set, for working through it together in a lesson:
 * each question with its topic, the answer, what ZiChen has put (live), the time he's spent on it,
 * a red/amber/green mark and a note. Notes save as you type and he sees them with his results.
 */
export function Teach({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [key, setKey] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [notes, setNotes] = useState<Record<string, QuestionNote>>({});
  const [name, setName] = useState("");
  const [saving, setSaving] = useState<Record<string, "saving" | "saved" | "error">>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    supabase.from("assignments").select("*").eq("id", assignmentId).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    supabase.from("assignment_keys").select("answers").eq("assignment_id", assignmentId).maybeSingle().then(({ data }) => setKey((data?.answers as Record<string, string>) ?? {}));
    supabase.from("question_notes").select("*").eq("assignment_id", assignmentId).then(({ data }) =>
      setNotes(Object.fromEntries(((data as QuestionNote[] | null) ?? []).map((n) => [n.question_id, n]))));
    supabase.from("profiles").select("display_name").eq("id", studentId).maybeSingle().then(({ data }) => setName(data?.display_name?.split(" ")[0] ?? "Pupil"));
  }, [assignmentId, studentId]);

  // His latest attempt, refreshed every 4 seconds while it's in progress, so his answers appear as he types.
  useEffect(() => {
    let live = true;
    const load = async () => {
      const { data } = await supabase.from("attempts").select("*").eq("assignment_id", assignmentId).order("started_at", { ascending: false }).limit(1);
      if (live) setAttempt(((data as Attempt[] | null) ?? [])[0] ?? null);
    };
    void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 4000);
    return () => { live = false; clearInterval(t); };
  }, [assignmentId]);

  function save(qid: string, patch: Partial<Pick<QuestionNote, "rag" | "note">>) {
    const cur = notes[qid] ?? { assignment_id: assignmentId, question_id: qid, rag: null, note: "", updated_at: "" };
    const next = { ...cur, ...patch };
    setNotes((n) => ({ ...n, [qid]: next }));
    clearTimeout(timers.current[qid]);
    timers.current[qid] = setTimeout(async () => {
      setSaving((s) => ({ ...s, [qid]: "saving" }));
      const { error } = await supabase.from("question_notes").upsert({ assignment_id: assignmentId, question_id: qid, rag: next.rag, note: next.note });
      setSaving((s) => ({ ...s, [qid]: error ? "error" : "saved" }));
    }, patch.note != null ? 700 : 0);
  }

  const summary = useMemo(() => {
    if (!w) return [];
    const by: Record<string, { n: number; red: number; amber: number; green: number; right: number; marked: number }> = {};
    for (const q of w.questions) {
      const k = q.topic ?? "untagged";
      const t = (by[k] = by[k] ?? { n: 0, red: 0, amber: 0, green: 0, right: 0, marked: 0 });
      t.n++;
      const rag = notes[q.id]?.rag; if (rag) t[rag]++;
      const m = attempt?.marked?.[q.id];
      if (m && m.correct != null) { t.marked++; if (m.correct) t.right++; }
    }
    return Object.entries(by);
  }, [w, notes, attempt]);

  if (!w) return <Shell back={{ href: `/tutor/${studentId}`, label: "Back" }}><Loading /></Shell>;
  const inProgress = attempt && !attempt.finished_at;
  // "Where he is": the question after the last one he's answered.
  const lastAnswered = attempt ? w.questions.map((q, i) => ((attempt.answers[q.id] ?? "").trim() ? i : -1)).reduce((a, b) => Math.max(a, b), -1) : -1;
  const currentIdx = Math.min(lastAnswered + 1, w.questions.length - 1);
  const jump = () => document.getElementById(`tq-${w.questions[currentIdx]?.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const answered = attempt ? w.questions.filter((q) => (attempt.answers[q.id] ?? "").trim()).length : 0;

  return (
    <Shell title={w.title} back={{ href: `/tutor/${studentId}`, label: name || "Back" }}>
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-4 py-2 text-sm">
        <span>
          {!attempt ? `${name} hasn't started yet. Ask him to open it from his dashboard.` : inProgress ? <><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden />{name} is working: {answered}/{w.questions.length} answered</> : `Handed in · ${attempt.score}/${attempt.max_score}${attempt.seconds_taken != null ? ` in ${secs(attempt.seconds_taken * 1000)}` : ""}`}
        </span>
        <span className="flex items-center gap-3">
          {inProgress && <button type="button" onClick={jump} className="min-h-[40px] rounded-md border border-primary px-3 text-sm text-primary">Jump to Q{currentIdx + 1}</button>}
          <span className="text-muted-foreground">{Object.values(notes).filter((n) => n.rag).length}/{w.questions.length} marked</span>
          <Link href={`/tutor/${studentId}/live/${assignmentId}`} className={btnGhost}>Run as a live lesson</Link>
        </span>
      </div>

      <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">Teach has been replaced by the live lesson and its summary (Work tab › Lessons done), where you can now edit notes and marks too. This page stays for old links.</p>
      <ol className="space-y-3">
        {w.questions.map((q, i) => {
          const n = notes[q.id];
          const given = attempt?.answers[q.id];
          const m = attempt?.marked?.[q.id];
          const t = attempt?.timings?.[q.id];
          return (
            <li key={q.id} id={`tq-${q.id}`} className={`scroll-mt-16 rounded-md border p-4 pb-5 ${n?.rag ? RAG_STYLE[n.rag] : "border-border bg-card"}`}>
              <div className="grid gap-3 md:grid-cols-[1fr_280px]">
                <div className="min-w-0">
                  <p className="mb-1 text-xs text-muted-foreground">{topicTitle(q.topic)}{q.marks && q.marks > 1 ? ` · ${q.marks} marks` : ""}</p>
                  <p className="whitespace-pre-line">{i + 1}. {q.prompt}</p>
                  <Pic spec={q.pic} />
                  {q.options && <p className="mt-1 text-sm text-muted-foreground">{q.options.join(" · ")}</p>}
                  <p className="mt-2 text-sm"><span className="text-muted-foreground">Answer:</span> <span className="font-medium">{key[q.id] ?? "(you mark)"}</span></p>
                  <p className="text-sm">
                    <span className="text-muted-foreground">{name}:</span> {given?.trim() ? given : <span className="text-muted-foreground">nothing yet</span>}
                    {m?.correct === true ? " ✅" : m?.correct === false ? " ❌" : ""}
                    {t != null && <span className="text-muted-foreground"> · {secs(t)}</span>}
                  </p>
                </div>
                <div>
                  <div className="flex gap-1" role="group" aria-label={`Mark question ${i + 1}`}>
                    {(["red", "amber", "green"] as Rag[]).map((r) => (
                      <button key={r} type="button" aria-pressed={n?.rag === r} onClick={() => save(q.id, { rag: n?.rag === r ? null : r })}
                        className={`min-h-[44px] flex-1 rounded-md border text-sm capitalize ${n?.rag === r ? `${RAG_BTN[r]} border-transparent font-medium` : "border-border bg-card"}`}>{r}</button>
                    ))}
                  </div>
                  <textarea aria-label={`Note on question ${i + 1}`} rows={3} value={n?.note ?? ""} onChange={(e) => save(q.id, { note: e.target.value })}
                    placeholder="What we talked through, what clicked, what didn't…" className="mt-2 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring" />
                  <p className="mt-1 h-4 text-xs text-muted-foreground" aria-live="polite">{saving[q.id] === "saving" ? "Saving…" : saving[q.id] === "saved" ? "Saved" : saving[q.id] === "error" ? "Didn't save, keep typing to retry" : ""}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <section className={`${card} mt-6`}>
        <h2 className="mb-2 font-medium">By topic</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Topic</th><th className="font-normal">Qs</th><th className="font-normal">Right</th><th className="font-normal">Your marks</th></tr></thead>
          <tbody>
            {summary.map(([k, s]) => (
              <tr key={k} className="border-t border-border">
                <td className="py-2 pr-2">{topicTitle(k === "untagged" ? null : k)}</td>
                <td>{s.n}</td>
                <td>{s.marked ? `${s.right}/${s.marked}` : "–"}</td>
                <td className="whitespace-nowrap">
                  {s.green > 0 && <span className="mr-1 rounded bg-emerald-700 px-1.5 text-white" aria-label={`${s.green} green`}>{s.green}</span>}
                  {s.amber > 0 && <span className="mr-1 rounded bg-amber-400 px-1.5 text-amber-950" aria-label={`${s.amber} amber`}>{s.amber}</span>}
                  {s.red > 0 && <span className="rounded bg-red-700 px-1.5 text-white" aria-label={`${s.red} red`}>{s.red}</span>}
                  {!s.green && !s.amber && !s.red && "–"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted-foreground">Use the reds and ambers to pick the topic tiles for the next lessons.</p>
      </section>
    </Shell>
  );
}
