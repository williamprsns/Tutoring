import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { Assignment, LiveNote, LiveSession, QuestionNote, Variant } from "./types";
import { btn, btnGhost, card, ErrorNote, Loading, Shell } from "./ui";
import { topicByKey, topicTitle } from "./data";
import { Pic } from "./Pic";
import { clock, keyOf, useLive, useNow, VARIANT_LABEL, versionOf } from "./live";

type Rag = "red" | "amber" | "green";
const RAG_BTN: Record<Rag, string> = { red: "bg-red-700 text-white", amber: "bg-amber-400 text-amber-950", green: "bg-emerald-700 text-white" };
const RAG_DOT: Record<Rag, string> = { red: "bg-red-600", amber: "bg-amber-400", green: "bg-emerald-600" };
const VARIANTS: Variant[] = ["steps", "core", "challenge"];
const VARIANT_HELP: Record<Variant, string> = { steps: "easier, with steps", core: "the question as set", challenge: "harder" };
const QUICK_MS = 60_000;

const subjectOf = (topic?: string) => (topic ? topicByKey.get(topic)?.subject ?? "Other" : "Other");

/**
 * William's console for a live lesson. He picks the question and its version (Steps, Core or Challenge),
 * reveals hints one at a time, watches the pupil type, marks red/amber/green, and writes notes he can share
 * to the pupil's screen. A practice run does the same against his own "View as" tab and never touches the pupil's record.
 */
export function LiveTutor({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const [w, setW] = useState<Assignment | null>(null);
  const [key, setKey] = useState<Record<string, string>>({});
  const [rags, setRags] = useState<Record<string, QuestionNote>>({});
  const [name, setName] = useState("him");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { session, setSession, responses, notes, setNotes } = useLive(sessionId);
  const now = useNow();
  const noteTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [noteState, setNoteState] = useState<"" | "saving" | "saved" | "error">("");

  useEffect(() => {
    supabase.from("assignments").select("*").eq("id", assignmentId).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    supabase.from("assignment_keys").select("answers").eq("assignment_id", assignmentId).maybeSingle().then(({ data }) => setKey((data?.answers as Record<string, string>) ?? {}));
    supabase.from("question_notes").select("*").eq("assignment_id", assignmentId).then(({ data }) =>
      setRags(Object.fromEntries(((data as QuestionNote[] | null) ?? []).map((n) => [n.question_id, n]))));
    supabase.from("profiles").select("display_name").eq("id", studentId).maybeSingle().then(({ data }) => setName(data?.display_name?.split(" ")[0] ?? "him"));
    supabase.from("live_sessions").select("id").eq("assignment_id", assignmentId).eq("status", "live").order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => { setSessionId(((data as { id: string }[] | null) ?? [])[0]?.id ?? null); setLooked(true); });
  }, [assignmentId, studentId]);

  async function start(practice: boolean) {
    if (!w?.questions.length) return;
    setError(null);
    const { data, error: e } = await supabase.from("live_sessions")
      .insert({ student_id: studentId, assignment_id: assignmentId, question_id: w.questions[0].id, practice }).select("*").single();
    if (e || !data) { setError("Couldn't start the lesson. Try again."); return; }
    setSession(data as LiveSession);
    setSessionId((data as LiveSession).id);
  }

  async function update(patch: Partial<LiveSession>) {
    if (!session) return;
    setSession({ ...session, ...patch });
    const { error: e } = await supabase.from("live_sessions").update(patch).eq("id", session.id);
    if (e) setError("That change didn't reach his screen. Try again.");
  }
  const goTo = (question_id: string, variant: Variant) =>
    update({ question_id, variant, hints_shown: 0, question_started_at: new Date().toISOString() });

  function saveRag(qid: string, rag: Rag | null) {
    const cur = rags[qid] ?? { assignment_id: assignmentId, question_id: qid, rag: null, note: "", updated_at: "" };
    setRags((m) => ({ ...m, [qid]: { ...cur, rag } }));
    void supabase.from("question_notes").upsert({ assignment_id: assignmentId, question_id: qid, rag, note: cur.note });
  }

  function saveNote(qkey: string, patch: Partial<Pick<LiveNote, "body" | "shared">>) {
    if (!session) return;
    const cur = notes[qkey] ?? { session_id: session.id, question_key: qkey, body: "", shared: false, updated_at: "" };
    const next = { ...cur, ...patch, updated_at: new Date().toISOString() };
    setNotes((m) => ({ ...m, [qkey]: next }));
    clearTimeout(noteTimers.current[qkey]);
    noteTimers.current[qkey] = setTimeout(async () => {
      setNoteState("saving");
      const { error: e } = await supabase.from("live_notes").upsert({ session_id: session.id, question_key: qkey, body: next.body, shared: next.shared, updated_at: next.updated_at });
      setNoteState(e ? "error" : "saved");
    }, patch.body != null ? 400 : 0);
  }

  const groups = useMemo(() => {
    const g: { subject: string; items: { id: string; n: number }[] }[] = [];
    w?.questions.forEach((q, i) => {
      const s = subjectOf(q.topic);
      const last = g[g.length - 1];
      if (last?.subject === s) last.items.push({ id: q.id, n: i + 1 }); else g.push({ subject: s, items: [{ id: q.id, n: i + 1 }] });
    });
    return g;
  }, [w]);

  const back = { href: `/tutor/${studentId}`, label: name === "him" ? "Back" : name };
  if (!w || !looked) return <Shell back={back}><Loading /></Shell>;

  if (!session || session.status === "ended") {
    return (
      <Shell title={`Live lesson: ${w.title}`} back={back}>
        {session?.status === "ended" && <p className={`${card} mb-4 text-sm`}>That {session.practice ? "practice run" : "lesson"} has ended. {Object.values(responses).filter((r) => r.answer).length} answers are saved{session.practice ? " (practice, not on his record)" : " and count towards his Insights"}.</p>}
        <HowItWorks name={name} open />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={btn} onClick={() => void start(false)}>Start live lesson with {name}</button>
          <button type="button" className={btnGhost} onClick={() => void start(true)}>Practice run (nothing saved to his record)</button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{w.questions.length} questions. For a practice run, open "View as {name}" in a second tab and press Live lesson there.</p>
        <ErrorNote text={error} />
      </Shell>
    );
  }

  const idx = Math.max(0, w.questions.findIndex((q) => q.id === session.question_id));
  const q = w.questions[idx];
  const v = versionOf(q, session.variant);
  const qkey = keyOf(q.id, session.variant);
  const r = responses[qkey];
  const note = notes[qkey];
  const elapsed = Math.max(0, now - new Date(session.question_started_at).getTime());
  const hints = v.hints ?? [];
  const nextQ = w.questions[idx + 1];
  const prevQ = w.questions[idx - 1];
  const suggested: Variant = r?.correct === true ? (r.ms != null && r.ms < QUICK_MS ? "challenge" : "core") : r?.correct === false ? "steps" : "core";
  const why = r?.correct === true ? (suggested === "challenge" ? "right and quick" : "right, took a while") : r?.correct === false ? "not right this time" : "no answer marked yet";
  const done = Object.values(responses).filter((x) => x.answer);
  const right = done.filter((x) => x.correct).length;

  return (
    <Shell back={back}>
      {/* Top bar: where we are, the thinking clock, and the controls that affect his screen. */}
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-background px-4 py-2 text-sm">
        <span className="font-medium">{session.practice ? "Practice run" : <><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden />Live with {name}</>}</span>
        <span>Q{idx + 1}/{w.questions.length} · {VARIANT_LABEL[session.variant]}</span>
        <span className="rounded-md bg-card px-2 font-mono text-xl tabular-nums" role="timer" aria-label={`Thinking time ${clock(elapsed)}`}>⏱ {clock(elapsed)}</span>
        <button type="button" className="min-h-[40px] rounded-md border border-border px-3" aria-pressed={session.timer_visible} onClick={() => void update({ timer_visible: !session.timer_visible })}>
          {session.timer_visible ? "Hide clock from him" : "Show clock to him"}
        </button>
        <span className="text-muted-foreground">{right}/{done.length} right</span>
        <button type="button" className="ml-auto min-h-[40px] rounded-md border border-red-300 px-3 text-red-800" onClick={() => void update({ status: "ended", ended_at: new Date().toISOString() })}>End {session.practice ? "practice" : "lesson"}</button>
      </div>
      <ErrorNote text={error} />

      <nav aria-label="Questions" className="mb-4 space-y-2">
        {groups.map((g) => (
          <div key={`${g.subject}-${g.items[0].n}`} className="flex flex-wrap items-center gap-1">
            <span className="w-20 shrink-0 text-xs text-muted-foreground">{g.subject}</span>
            {g.items.map(({ id, n }) => {
              const rag = rags[id]?.rag;
              const answered = VARIANTS.map((x) => responses[keyOf(id, x)]).filter((x) => x?.answer);
              const ok = answered.some((x) => x!.correct) ? "✓" : answered.length ? "✗" : "";
              return (
                <button key={id} type="button" onClick={() => void goTo(id, "core")} aria-current={id === q.id ? "true" : undefined}
                  aria-label={`Question ${n}${rag ? `, marked ${rag}` : ""}${ok === "✓" ? ", right" : ok === "✗" ? ", not right" : ""}`}
                  className={`relative min-h-[36px] min-w-[36px] rounded border px-1 text-xs ${id === q.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-ring"}`}>
                  {n}{ok && <span aria-hidden className="ml-0.5">{ok}</span>}
                  {rag && <span aria-hidden className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full ${RAG_DOT[rag]}`} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="grid gap-4 md:grid-cols-[1fr_300px]">
        <section className={card} aria-label="Current question">
          <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Version on his screen">
            {VARIANTS.map((x) => {
              const has = x === "core" || !!q[x];
              return (
                <button key={x} type="button" disabled={!has} aria-pressed={session.variant === x} onClick={() => void goTo(q.id, x)}
                  className={`min-h-[44px] flex-1 rounded-md border px-2 text-sm ${session.variant === x ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border bg-card"} disabled:opacity-40`}>
                  {VARIANT_LABEL[x]}<span className="block text-xs opacity-80">{VARIANT_HELP[x]}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{topicTitle(q.topic)}</p>
          <p className="mt-1 whitespace-pre-line text-lg font-medium">{idx + 1}. {v.prompt}</p>
          <Pic spec={v.pic} />
          {v.options && <p className="mt-1 text-sm text-muted-foreground">{v.options.join(" · ")}</p>}
          <p className="mt-3 text-sm"><span className="text-muted-foreground">Answer:</span> <span className="font-semibold">{key[qkey] ?? "(you judge)"}</span></p>

          <div className="mt-3 rounded-md border border-border bg-background p-3 text-sm" aria-live="polite">
            <p><span className="text-muted-foreground">{name} is typing:</span> {r?.draft?.trim() ? <span className="font-medium">{r.draft}</span> : <span className="text-muted-foreground">nothing yet</span>}</p>
            {r?.answer != null && (
              <p className="mt-1"><span className="text-muted-foreground">Sent:</span> <span className="font-medium">{r.answer}</span>
                {r.correct === true ? " ✅" : r.correct === false ? " ❌" : " (you judge)"}{r.ms != null && <span className="text-muted-foreground"> · {clock(r.ms)}</span>}</p>
            )}
          </div>

          <div className="mt-3">
            <p className="text-sm font-medium">{hints.length ? `Hints on his screen: ${session.hints_shown}/${hints.length}` : "No hints on this version. If he's stuck, switch to Steps."}</p>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
              {hints.map((h, i) => <li key={i} className={i < session.hints_shown ? "" : "text-muted-foreground"}>{h}{i < session.hints_shown ? " ✓ shown" : ""}</li>)}
            </ol>
            {hints.length > 0 && <div className="mt-2 flex gap-2">
              <button type="button" className={btnGhost} disabled={session.hints_shown >= hints.length} onClick={() => void update({ hints_shown: session.hints_shown + 1 })}>Show next hint</button>
              {session.hints_shown > 0 && <button type="button" className="min-h-[44px] px-2 text-sm underline" onClick={() => void update({ hints_shown: session.hints_shown - 1 })}>Hide last hint</button>}
            </div>}
          </div>
        </section>

        <aside className="space-y-4">
          <section className={card} aria-label="Mark and note">
            <p className="mb-2 text-sm font-medium">Mark Q{idx + 1}</p>
            <div className="flex gap-1" role="group" aria-label={`Mark question ${idx + 1}`}>
              {(["red", "amber", "green"] as Rag[]).map((x) => (
                <button key={x} type="button" aria-pressed={rags[q.id]?.rag === x} onClick={() => saveRag(q.id, rags[q.id]?.rag === x ? null : x)}
                  className={`min-h-[44px] flex-1 rounded-md border text-sm capitalize ${rags[q.id]?.rag === x ? `${RAG_BTN[x]} border-transparent font-medium` : "border-border bg-card"}`}>{x}</button>
              ))}
            </div>
            <label className="mt-3 block text-sm">Note on this version
              <textarea rows={4} value={note?.body ?? ""} onChange={(e) => saveNote(qkey, { body: e.target.value })}
                placeholder="What he said, what clicked, a tip for him…" className="mt-1 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring" />
            </label>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button type="button" className={note?.shared ? btnGhost : btn} disabled={!note?.body?.trim()} onClick={() => saveNote(qkey, { shared: !note?.shared })}>
                {note?.shared ? "Unshare" : "Share with him"}
              </button>
              <span className="text-xs text-muted-foreground" aria-live="polite">{noteState === "saving" ? "Saving…" : noteState === "saved" || note?.shared ? (note?.shared ? "✓ On his screen" : "Saved, only you see it") : noteState === "error" ? "Didn't save" : ""}</span>
            </div>
          </section>

          <section className={card} aria-label="Next question">
            <p className="text-sm font-medium">{nextQ ? `Next: Q${idx + 2}` : "That was the last question"}</p>
            {nextQ && (
              <>
                <p className="mt-1 text-xs text-muted-foreground">Suggested: {VARIANT_LABEL[suggested]} ({why})</p>
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {VARIANTS.map((x) => {
                    const has = x === "core" || !!nextQ[x];
                    return (
                      <button key={x} type="button" disabled={!has} onClick={() => void goTo(nextQ.id, x)}
                        className={`min-h-[44px] rounded-md border text-sm ${x === suggested ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border bg-card"} disabled:opacity-40`}>{VARIANT_LABEL[x]}</button>
                    );
                  })}
                </div>
              </>
            )}
            {prevQ && <button type="button" className="mt-2 min-h-[44px] text-sm underline" onClick={() => void goTo(prevQ.id, "core")}>← Back to Q{idx}</button>}
          </section>
        </aside>
      </div>

      <div className="mt-6"><HowItWorks name={name} /></div>
      <Summary w={w} responses={responses} />
    </Shell>
  );
}

function HowItWorks({ name, open = false }: { name: string; open?: boolean }) {
  return (
    <details className={card} open={open}>
      <summary className="min-h-[44px] cursor-pointer py-2 font-medium">How a live lesson works</summary>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
        <li>Start the lesson here. A "Join live lesson" button appears on {name}'s dashboard, and his screen then follows yours.</li>
        <li>Every question starts at Core. The clock on both screens counts up from when it appears; hide it from him if it's making him rush.</li>
        <li>Let him think aloud first. Wait at least five seconds before saying anything, then ask "talk me through it".</li>
        <li>If he's stuck, show one hint at a time. If he's still stuck after the hints, switch to Steps: an easier version with a staircase of hints.</li>
        <li>If he gets it right and quickly, try Challenge on the same question, or start the next question at Challenge.</li>
        <li>You see his typing as it happens, then the answer he sends, marked against the key, with his time.</li>
        <li>Mark each question red, amber or green for yourself, and write a note. Press "Share with him" and it appears on his screen at once; unshared notes stay private.</li>
        <li>For the next question, press Steps, Core or Challenge. The highlighted one is a suggestion: Challenge if he was right in under a minute, Steps if he wasn't right.</li>
        <li>End the lesson when you're done. Answers from a real lesson count in his Insights; a practice run's never do.</li>
      </ol>
    </details>
  );
}

function Summary({ w, responses }: { w: Assignment; responses: Record<string, import("./types").LiveResponse> }) {
  const rows = Object.values(responses).filter((r) => r.answer);
  if (!rows.length) return null;
  const by: Record<string, { n: number; right: number; ms: number }> = {};
  for (const r of rows) {
    const s = subjectOf(r.topic_key ?? undefined);
    const t = (by[s] = by[s] ?? { n: 0, right: 0, ms: 0 });
    t.n++; if (r.correct) t.right++; t.ms += r.ms ?? 0;
  }
  const num = (k: string) => w.questions.findIndex((q) => q.id === k.split(".")[0]) + 1;
  return (
    <section className={`${card} mt-4`}>
      <h2 className="mb-2 font-medium">This lesson so far</h2>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Subject</th><th className="font-normal">Answered</th><th className="font-normal">Right</th><th className="font-normal">Average time</th></tr></thead>
        <tbody>
          {Object.entries(by).map(([s, t]) => (
            <tr key={s} className="border-t border-border"><td className="py-2">{s}</td><td>{t.n}</td><td>{t.right}</td><td>{clock(t.ms / t.n)}</td></tr>
          ))}
        </tbody>
      </table>
      <details className="mt-2 text-sm">
        <summary className="min-h-[44px] cursor-pointer py-2">Every answer</summary>
        <ol className="space-y-1">
          {[...rows].sort((a, b) => num(a.question_key) - num(b.question_key)).map((r) => (
            <li key={r.question_key}>Q{num(r.question_key)}{r.question_key.includes(".") ? ` ${VARIANT_LABEL[r.question_key.split(".")[1] as Variant]}` : ""}: {r.answer} {r.correct === true ? "✅" : r.correct === false ? "❌" : ""}{r.ms != null ? ` · ${clock(r.ms)}` : ""}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
