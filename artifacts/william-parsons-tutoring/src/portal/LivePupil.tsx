import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, LiveSession } from "./types";
import { btn, card, input, Loading, Shell, useAuth } from "./ui";
import { Pic } from "./Pic";
import { clock, keyOf, markLocal, useLive, useNow, versionOf } from "./live";

/**
 * The pupil's side of a live lesson. William chooses the question and its version; this page follows him.
 * Typing reaches William as it happens, "Send" hands the answer in, and notes William shares appear here at once.
 * In preview (William's "View as" tab) it follows a practice run instead, and nothing reaches the pupil's record.
 */
export function LivePupil({ studentId, preview = false }: { studentId?: string; preview?: boolean }) {
  const { profile } = useAuth();
  const uid = studentId ?? profile?.id ?? "";
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  const [w, setW] = useState<Assignment | null>(null);
  const [key, setKey] = useState<Record<string, string>>({});
  const { session, responses, setResponses, notes } = useLive(sessionId);
  const now = useNow();

  // Find the lesson that's running (and notice when a new one starts).
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const find = async () => {
      const { data } = await supabase.from("live_sessions").select("id").eq("student_id", uid).eq("status", "live").eq("practice", preview)
        .order("created_at", { ascending: false }).limit(1);
      if (!alive) return;
      const id = ((data as { id: string }[] | null) ?? [])[0]?.id ?? null;
      // Keep showing a lesson that has just ended (its "finished" screen) until a new one starts.
      setSessionId((cur) => id ?? cur);
      setLooked(true);
    };
    void find();
    const t = setInterval(() => { if (!document.hidden) void find(); }, 4000);
    const ch = supabase.channel(`live-find-${uid}-${preview ? "p" : "r"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "live_sessions", filter: `student_id=eq.${uid}` }, () => void find())
      .subscribe();
    return () => { alive = false; clearInterval(t); void supabase.removeChannel(ch); };
  }, [uid, preview]);

  useEffect(() => {
    if (!session?.assignment_id) return;
    supabase.from("assignments").select("*").eq("id", session.assignment_id).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    if (preview) supabase.from("assignment_keys").select("answers").eq("assignment_id", session.assignment_id).maybeSingle()
      .then(({ data }) => setKey((data?.answers as Record<string, string>) ?? {}));
  }, [session?.assignment_id, preview]);

  const back = preview ? { href: `/tutor/${uid}/as`, label: "His dashboard" } : { href: "/", label: "My dashboard" };
  const banner = preview ? (
    <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      Practice run: this is his live-lesson screen. Your answers here go to your tutor tab but never to his record.
    </p>
  ) : null;

  if (!looked) return <Shell back={back}><Loading /></Shell>;
  if (!session) {
    return (
      <Shell title="Live lesson" back={back}>
        {banner}
        <div className={card}>
          <p className="font-medium">Waiting for William to start…</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {preview ? "Start a practice run from the tutor tab (Live lesson → Practice run) and this page will follow it." : "Keep this page open. It will change by itself when the lesson begins."}
          </p>
        </div>
      </Shell>
    );
  }
  if (session.status === "ended") {
    return (
      <Shell title="Lesson finished" back={back}>
        {banner}
        <div className={card}>
          <p className="font-medium">Well done today! 🎉</p>
          <p className="mt-1 text-sm text-muted-foreground">You answered {Object.values(responses).filter((r) => r.answer).length} questions.</p>
          <SharedNotes notes={Object.values(notes).filter((n) => n.shared && n.body.trim())} w={w} />
          <Link href={back.href} className={`${btn} mt-4`}>{back.label}</Link>
        </div>
      </Shell>
    );
  }
  if (!w) return <Shell back={back}>{banner}<Loading /></Shell>;

  return (
    <Shell back={back}>
      {banner}
      <Question
        key={`${session.question_id}.${session.variant}`}
        w={w} session={session} now={now} preview={preview} answerKey={key}
        response={responses[keyOf(session.question_id, session.variant)]}
        onLocal={(r) => setResponses((m) => ({ ...m, [r.question_key]: r }))}
        note={notes[keyOf(session.question_id, session.variant)]}
      />
      <SharedNotes notes={Object.values(notes).filter((n) => n.shared && n.body.trim() && n.question_key !== keyOf(session.question_id, session.variant))} w={w} earlier />
    </Shell>
  );
}

type QProps = {
  w: Assignment; session: LiveSession; now: number; preview: boolean; answerKey: Record<string, string>;
  response?: import("./types").LiveResponse; note?: import("./types").LiveNote;
  onLocal: (r: import("./types").LiveResponse) => void;
};

function Question({ w, session, now, preview, answerKey, response, note, onLocal }: QProps) {
  const idx = w.questions.findIndex((q) => q.id === session.question_id);
  const q = w.questions[idx];
  const v = q ? versionOf(q, session.variant) : null;
  const qkey = keyOf(session.question_id, session.variant);
  const [value, setValue] = useState(response?.answer ?? response?.draft ?? "");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(response?.answer ? "sent" : "idle");
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const started = new Date(session.question_started_at).getTime();
  const elapsed = Math.max(0, now - started);
  const hints = useMemo(() => (v?.hints ?? []).slice(0, session.hints_shown), [v, session.hints_shown]);

  async function send(text: string, final: boolean) {
    const ms = Math.max(0, Date.now() - started);
    if (preview) {
      if (!session.practice) return; // a real lesson is read-only from the tutor's preview
      const row = {
        session_id: session.id, question_key: qkey, topic_key: q?.topic ?? null, draft: text,
        ...(final ? { answer: text, correct: markLocal(v!.type, text, answerKey[qkey]), ms, submitted_at: new Date().toISOString() } : {}),
        updated_at: new Date().toISOString(),
      };
      onLocal({ answer: null, correct: null, ms: null, submitted_at: null, ...response, ...row } as import("./types").LiveResponse);
      const { error } = await supabase.from("live_responses").upsert(row);
      return error;
    }
    const { error } = await supabase.rpc("live_answer", { p_session: session.id, p_key: qkey, p_answer: text, p_final: final, p_ms: final ? ms : null });
    return error;
  }

  function type(text: string) {
    setValue(text);
    if (state === "sent") setState("idle");
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => void send(text, false), 500);
  }
  async function submit(text = value) {
    if (!text.trim()) return;
    clearTimeout(draftTimer.current);
    setValue(text);
    setState("sending");
    const error = await send(text, true);
    setState(error ? "error" : "sent");
  }
  useEffect(() => () => clearTimeout(draftTimer.current), []);

  if (!q || !v) return <p className={card}>William is choosing the next question…</p>;
  const tag = session.variant === "steps" ? "🪜 Steps" : session.variant === "challenge" ? "🔥 Challenge" : null;

  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 flex min-h-[52px] items-center justify-between gap-2 bg-background/95 px-4 py-2 backdrop-blur">
        <p className="text-sm text-muted-foreground">Question {idx + 1} of {w.questions.length}{tag && <span className="ml-2 whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{tag}</span>}</p>
        {session.timer_visible && (
          <div className="shrink-0 rounded-full border border-border bg-card px-4 py-1.5 font-mono text-lg tabular-nums shadow-sm" role="timer" aria-label={`Thinking time ${clock(elapsed)}`}>
            ⏱ {clock(elapsed)}
          </div>
        )}
      </div>
      <h1 className="mt-2 whitespace-pre-line text-2xl font-semibold !leading-snug">{v.prompt}</h1>
      <Pic spec={v.pic} />
      <p className="mt-2 text-sm text-muted-foreground">Take your time and say what you're thinking out loud.</p>

      {hints.length > 0 && (
        <ol className="mt-4 space-y-2" aria-label="Hints" aria-live="polite">
          {hints.map((h, i) => <li key={i} className="rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sky-950"><span className="font-medium">Hint {i + 1}:</span> {h}</li>)}
        </ol>
      )}

      <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {v.type === "choice" && v.options ? (
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Choose an answer">
            {v.options.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => type(o)}
                className={`min-h-[52px] rounded-md border px-4 py-2 text-left text-base ${value === o ? "border-primary bg-primary/10 font-medium" : "border-border bg-card hover:border-ring"}`}>{o}</button>
            ))}
          </div>
        ) : (
          <label className="block text-sm">Your answer
            {v.type === "text" && v.prompt.length > 80 ? (
              <textarea rows={4} value={value} onChange={(e) => type(e.target.value)} className={`${input} py-2`} />
            ) : (
              <input value={value} onChange={(e) => type(e.target.value)} inputMode={v.type === "number" ? "decimal" : "text"} autoComplete="off" className={`${input} text-lg`} />
            )}
          </label>
        )}
        <div className="mt-3 flex items-center gap-3">
          <button type="submit" className={`${btn} shrink-0 whitespace-nowrap`} disabled={!value.trim() || state === "sending"}>{state === "sent" ? "Send again" : "Send answer"}</button>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {state === "sending" ? "Sending…" : state === "sent" ? "Sent ✓ Now tell William how you got it." : state === "error" ? "Didn't send. Try again." : ""}
          </span>
        </div>
      </form>

      {note?.shared && note.body.trim() && (
        <div className="mt-5 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950" aria-live="polite">
          <p className="text-sm font-medium">From William</p>
          <p className="whitespace-pre-line">{note.body}</p>
        </div>
      )}
    </>
  );
}

function SharedNotes({ notes, w, earlier = false }: { notes: import("./types").LiveNote[]; w: Assignment | null; earlier?: boolean }) {
  if (!notes.length) return null;
  const num = (k: string) => (w ? w.questions.findIndex((q) => q.id === k.split(".")[0]) + 1 : 0);
  const sorted = [...notes].sort((a, b) => num(a.question_key) - num(b.question_key));
  return (
    <details className="mt-6" open={!earlier}>
      <summary className="min-h-[44px] cursor-pointer py-2 font-medium">{earlier ? `Earlier notes from William (${notes.length})` : "William's notes"}</summary>
      <ul className="space-y-2">
        {sorted.map((n) => (
          <li key={n.question_key} className={`${card} text-sm`}>
            <span className="text-muted-foreground">Question {num(n.question_key)}{n.question_key.includes(".") ? ` (${n.question_key.split(".")[1]})` : ""}: </span>
            <span className="whitespace-pre-line">{n.body}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
