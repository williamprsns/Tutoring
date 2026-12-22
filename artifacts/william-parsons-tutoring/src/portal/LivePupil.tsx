import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { WidgetInput, type TreeNode } from "./Widgets";
import type { Assignment, LiveAnswer, LiveNote, LivePresence, LiveResponse, LiveSession } from "./types";
import { btn, card, input, Loading } from "./ui";
import { Pic } from "./Pic";
import { Visual } from "./Visual";
import { AnswerInput, Maths } from "./Maths";
import { beacon, clock, keyOf, markLocal, orderOf, useLive, useNow, versionOf } from "./live";
import { ARCADE, gameUrl } from "./data";
import { GameTopics } from "./GameTopics";

/**
 * The pupil's side of a live lesson, at the top of his dashboard. There's nothing to join or start: when William starts the
 * lesson this appears, and it shows only what William puts there (a question, two to pick from, or a game).
 * Typing reaches William as it happens, "Send" hands the answer in, and notes William shares appear here at once.
 * In preview (William's "View as" tab) it follows a practice run instead, and nothing reaches the pupil's record.
 */
export function LiveStage({ uid, preview = false, onLive }: { uid: string; preview?: boolean; onLive: (live: boolean) => void }) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [w, setW] = useState<Assignment | null>(null);
  const [key, setKey] = useState<Record<string, string>>({});
  const [closed, setClosed] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  const { session, setSession, responses, setResponses, notes, log, setLog } = useLive(sessionId);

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
    };
    void find();
    const t = setInterval(() => { if (!document.hidden) void find(); }, 4000);
    return () => { alive = false; clearInterval(t); };
  }, [uid, preview]);

  // Load the questions, and reload when William adds one during the lesson.
  const missing = !!session && !!w && !w.questions.some((q) => q.id === session.question_id);
  useEffect(() => {
    if (!session?.assignment_id) return;
    supabase.from("assignments").select("*").eq("id", session.assignment_id).maybeSingle().then(({ data }) => setW(data as Assignment | null));
    if (preview) supabase.from("assignment_keys").select("answers").eq("assignment_id", session.assignment_id).maybeSingle()
      .then(({ data }) => setKey((data?.answers as Record<string, string>) ?? {}));
  }, [session?.assignment_id, preview, missing]);

  useEffect(() => () => { beacon.key = null; beacon.tool = null; }, []);

  const live = session?.status === "live";
  const showing = !!session && closed !== session.id;
  useEffect(() => { onLive(live); }, [live]);
  // Tell William whether the lesson is on his screen or he has scrolled down past it.
  useEffect(() => {
    if (!live || !box.current) return;
    beacon.stage = "in"; beacon.bump();
    const io = new IntersectionObserver(([e]) => { beacon.stage = e.isIntersecting ? "in" : "past"; beacon.bump(); });
    io.observe(box.current);
    return () => { io.disconnect(); beacon.stage = null; beacon.bump(); };
  }, [live]);
  // Something new from William comes into view by itself, wherever he had scrolled to.
  const push = session ? pushOf(session) : "";
  useEffect(() => { if (live && push && box.current && box.current.getBoundingClientRect().top < 0) box.current.scrollIntoView({ block: "start" }); }, [push, live]);

  if (!showing) return null;
  if (!live) return (
    <section className="mt-4" aria-label="Lesson finished"><Finished log={log} notes={notes} w={w} onClose={() => setClosed(session!.id)} /></section>
  );
  return (
    <section ref={box} aria-label="Live lesson" className="mt-4 scroll-mt-2 rounded-lg border-2 border-emerald-500 bg-background p-4">
      <p className="text-sm font-medium text-emerald-800" role="status"><span className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" aria-hidden />William is here</p>
      {!w ? <Loading /> : (
        <PupilScreen w={w} session={session!} responses={responses} notes={notes} preview={preview} answerKey={key}
          onSession={(p) => setSession({ ...session!, ...p })}
          onLocal={(r, entry) => { setResponses((m) => ({ ...m, [r.question_key]: r })); if (entry) setLog((l) => [...l, entry]); }} />
      )}
    </section>
  );
}

/** Changes whenever William puts something new on his screen. */
export const pushOf = (s: Pick<LiveSession, "id" | "stage" | "question_id" | "variant" | "game" | "choices" | "explain">) =>
  [s.explain ? "explain" : "", s.id, s.stage, s.stage === "question" ? `${s.question_id}.${s.variant}` : "", s.game ?? "", s.stage === "choice" ? JSON.stringify(s.choices) : ""].join("|");

/** What the pupil sees during the lesson. With `mirror`, the same picture read-only, for William's split view. */
export function PupilScreen({ w, session, responses, notes, preview = false, answerKey = {}, onLocal, onSession, mirror, presence }: {
  w: Assignment; session: LiveSession; responses: Record<string, LiveResponse>; notes: Record<string, LiveNote>;
  preview?: boolean; answerKey?: Record<string, string>; onLocal?: (r: LiveResponse, entry?: LiveAnswer) => void;
  mirror?: boolean; presence?: LivePresence | null; onSession?: (patch: Partial<LiveSession>) => void;
}) {
  const stage = session.stage ?? "question";
  useEffect(() => { if (!mirror && stage !== "question") { beacon.key = null; beacon.tool = null; beacon.bump(); } }, [stage, mirror]);
  if (stage === "ready") return <Ready mirror={mirror} />;
  if (stage === "choice") return <Choose w={w} session={session} mirror={mirror} onPicked={onSession} />;
  if (stage === "game") return <>{session.explain && <Explain />}<GameOnScreen session={session} preview={preview} mirror={mirror} /></>;
  const qkey = keyOf(session.question_id, session.variant);
  return (
    <>
      <Question key={qkey} w={w} session={session} preview={preview} answerKey={answerKey} response={responses[qkey]}
        onLocal={onLocal} note={notes[qkey]} mirror={mirror} presence={presence} />
      {!mirror && <SharedNotes notes={Object.values(notes).filter((n) => n.shared && n.body.trim() && n.question_key !== qkey)} w={w} earlier />}
    </>
  );
}

type QProps = {
  w: Assignment; session: LiveSession; preview: boolean; answerKey: Record<string, string>;
  response?: LiveResponse; note?: LiveNote; onLocal?: (r: LiveResponse, entry?: LiveAnswer) => void; mirror?: boolean; presence?: LivePresence | null;
};

function Question({ w, session, preview, answerKey, response, note, onLocal, mirror, presence }: QProps) {
  const now = useNow();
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
  const shown = mirror ? (response?.draft ?? "") : value;

  useEffect(() => { if (!mirror) { beacon.key = qkey; beacon.tool = null; beacon.bump(); } }, [qkey, mirror]);

  async function send(text: string, final: boolean) {
    const ms = Math.max(0, Date.now() - started);
    if (preview) {
      if (!session.practice) return null; // a real lesson is read-only from the tutor's preview
      const at = new Date().toISOString();
      const correct = final ? markLocal(v!.type, text, answerKey[qkey]) : null;
      const row = {
        session_id: session.id, question_key: qkey, topic_key: q?.topic ?? null, draft: text,
        ...(final ? { answer: text, correct, ms, submitted_at: at } : {}), updated_at: at,
      };
      let entry: LiveAnswer | undefined;
      if (final) {
        const { data } = await supabase.from("live_answer_log").insert({ session_id: session.id, question_key: qkey, answer: text, correct, ms }).select("*").single();
        entry = (data as LiveAnswer | null) ?? undefined;
      }
      onLocal?.({ answer: null, correct: null, ms: null, submitted_at: null, ...response, ...row } as LiveResponse, entry);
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
    draftTimer.current = setTimeout(() => void send(text, false), 400);
  }
  async function submit(text = value) {
    if (!text.trim() || /^\s*\/|\/\s*$/.test(text)) return;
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
      <div className={`${mirror ? "" : "sticky top-0 -mx-4 px-4 backdrop-blur"} z-20 flex min-h-[52px] items-center justify-between gap-2 bg-background/95 py-2`}>
        <p className="text-sm text-muted-foreground">{q.loop ? `Round ${q.loop}` : w.questions.some((x) => x.loop) ? (q.label ?? "Extra question") : `Question ${idx + 1} of ${w.questions.length}`}{tag && <span className="ml-2 whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{tag}</span>}</p>
        {session.timer_visible && (
          <div className="shrink-0 rounded-full border border-border bg-card px-4 py-1.5 font-mono text-lg tabular-nums shadow-sm" role="timer" aria-label={`Thinking time ${clock(elapsed)}`}>
            ⏱ {clock(elapsed)}
          </div>
        )}
      </div>
      {session.pen && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-sm font-medium text-white">✏️ Pen and paper allowed</p>}
      {(session.explain || state === "sent" || (mirror && !!response?.answer && response.draft === response.answer)) && <Explain sent={!session.explain} />}
      {orderOf(session.layout).map((k) => <Fragment key={k}>{({
        question: <>
      {mirror
        ? <p className="mt-2 whitespace-pre-line text-lg font-semibold leading-snug"><Maths text={v.prompt} /></p>
        : <h2 className="mt-2 whitespace-pre-line text-2xl font-semibold !leading-snug"><Maths text={v.prompt} /></h2>}
      <Pic spec={v.pic} />
      {!mirror && <p className="mt-2 text-sm text-muted-foreground">Take your time and say what you're thinking out loud.</p>}
      </>,
        hints: <>
      {hints.length > 0 && (
        <ol className="mt-4 space-y-2" aria-label="Hints" aria-live="polite">
          {hints.map((h, i) => <li key={i} className="rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sky-950"><span className="font-medium">Hint {i + 1}:</span> <Maths text={h} /></li>)}
        </ol>
      )}
      </>,
        answer: <>
      <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (!mirror) void submit(); }}>
        {v.widget ? (
          <WidgetInput key={`${session.question_id}.${session.variant}`} widget={v.widget} value={shown} onChange={type} disabled={mirror}
            onWork={mirror ? undefined : (t) => { beacon.tool = { kind: "tree", key: qkey, tree: t }; beacon.bump(); }}
            work={mirror && presence?.tool?.kind === "tree" && presence.tool.key === qkey ? (presence.tool.tree as TreeNode) : null} />
        ) : v.type === "choice" && v.options ? (
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Choose an answer">
            {v.options.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={shown === o} disabled={mirror} onClick={() => type(o)}
                className={`min-h-[52px] rounded-md border px-4 py-2 text-left text-base ${shown === o ? "border-primary bg-primary/10 font-medium" : "border-border bg-card hover:border-ring"}`}><Maths text={o} /></button>
            ))}
          </div>
        ) : v.type === "text" && v.prompt.length > 80 ? (
          <label className="block text-sm">Your answer
            <textarea rows={4} value={shown} disabled={mirror} onChange={(e) => type(e.target.value)} className={`${input} py-2`} />
          </label>
        ) : (
          <div className="text-sm">Your answer
            <AnswerInput value={shown} onChange={type} numeric={v.type === "number"} disabled={mirror} inputClass={input} />
          </div>
        )}
        {!mirror && (
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={`${btn} shrink-0 whitespace-nowrap`} disabled={!value.trim() || state === "sending"}>{state === "sent" ? "Send again" : "Send answer"}</button>
            <span className="text-sm text-muted-foreground" aria-live="polite">
              {state === "sending" ? "Sending…" : state === "sent" ? "Sent ✓" : state === "error" ? "Didn't send. Try again." : ""}
            </span>
          </div>
        )}
      </form>
      </>,
        visual: <>
      {session.visual && (
        <Visual kind={session.visual.kind} params={session.visual.params} reveal={!!session.visual.reveal} title={session.visual.title}
          readOnly={mirror} tool={mirror ? presence?.tool : undefined} tunable={!mirror}
          onTool={mirror ? undefined : (t) => { beacon.tool = t; beacon.bump(); }} />
      )}
      </>,
        game: <>
      <GameOnScreen session={session} preview={preview} mirror={mirror} />
      </>,
        note: <>
      {note?.shared && note.body.trim() && (
        <div className="mt-5 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950" aria-live="polite">
          <p className="text-sm font-medium">From William</p>
          <p className="whitespace-pre-line"><Maths text={note.body} /></p>
        </div>
      )}
      </>,
      } as Record<string, ReactNode>)[k]}</Fragment>)}
    </>
  );
}

/** The small sign that William is there, before anything is on the screen. */
function Ready({ mirror }: { mirror?: boolean }) {
  return (
    <div className="py-6 text-center">
      <p className="text-3xl" aria-hidden>👋</p>
      <p className={`mt-2 font-semibold ${mirror ? "text-lg" : "text-2xl"}`}>Your lesson has started</p>
      <p className="mt-1 text-muted-foreground">Nothing to press. Things will appear here.</p>
    </div>
  );
}

/** His turn to be the teacher: after every answer, and whenever William asks (in a game too). */
function Explain({ sent = false }: { sent?: boolean }) {
  return (
    <div className="my-3 rounded-md border-2 border-amber-400 bg-amber-50 px-4 py-3 text-amber-950" role="status">
      <p className="text-lg font-semibold"><span aria-hidden>🗣 </span>Your turn to teach</p>
      <p>{sent ? "Tell William how you got that answer." : "Stop for a moment and tell William what you're thinking."}</p>
    </div>
  );
}

/** Two questions; he taps the one he fancies and it opens. */
function Choose({ w, session, mirror, onPicked }: { w: Assignment; session: LiveSession; mirror?: boolean; onPicked?: (patch: Partial<LiveSession>) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  async function pick(q: string, v: LiveSession["variant"]) {
    if (busy) return;
    setBusy(q); setFailed(false);
    const { error } = await supabase.rpc("live_choose", { p_session: session.id, p_q: q, p_v: v });
    if (error) { setBusy(null); setFailed(true); return; }
    const picked = w.questions.find((x) => x.id === q);
    onPicked?.({ stage: "question", question_id: q, variant: v, hints_shown: 0, visual: null, game: null, explain: false, question_started_at: new Date().toISOString(), pen: !!(picked && versionOf(picked, v).pen) });
  }
  return (
    <div className="mt-3">
      <h2 className={`font-semibold ${mirror ? "text-lg" : "text-2xl"}`}>You choose. Which one?</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {(session.choices ?? []).map((c) => {
          const q = w.questions.find((x) => x.id === c.q);
          if (!q) return null;
          return (
            <button key={c.q + c.v} type="button" disabled={mirror || !!busy} onClick={() => void pick(c.q, c.v)}
              className={`flex min-h-[120px] flex-col rounded-lg border-2 p-4 text-left ${busy === c.q ? "border-primary bg-primary/10" : "border-sky-300 bg-sky-50 text-sky-950 hover:border-sky-600"}`}>
              <span className="text-lg font-semibold">{q.label ?? "Question"}{c.v === "challenge" ? " 🔥" : c.v === "steps" ? " 🪜" : ""}</span>
              <span className="mt-1 line-clamp-3 text-sm"><Maths text={versionOf(q, c.v).prompt} /></span>
            </button>
          );
        })}
      </div>
      {failed && <p className="mt-2 text-sm" role="alert">That didn't work. Try tapping it again.</p>}
    </div>
  );
}

/** The game William has put up. Each move is passed on to his console with the lesson's presence. */
function GameOnScreen({ session, preview, mirror }: { session: LiveSession; preview: boolean; mirror?: boolean }) {
  const game = session.game ? ARCADE.find((g) => g.slug === session.game) : null;
  useEffect(() => {
    if (!game || mirror) return;
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || (e.data as { type?: string })?.type !== "tutor-game") return;
      beacon.tool = { kind: "game", ...((e.data as { state: Record<string, unknown> }).state) };
      beacon.bump();
    };
    window.addEventListener("message", on);
    return () => { window.removeEventListener("message", on); beacon.tool = null; beacon.bump(); };
  }, [game?.slug, mirror]);
  if (!game) return null;
  return (
    <section className="mt-5" aria-label={`Game: ${game.title}`}>
      <p className="font-medium">{game.emoji} Game time: {game.title}</p>
      <GameTopics slug={game.slug} label="What you're practising" className="mb-2" />
      {mirror ? <p className="text-sm text-muted-foreground">(Playing on his screen.)</p> : (
        <iframe title={game.title} src={gameUrl(game.slug, { preview })} className="h-[560px] w-full rounded-md border border-border bg-card" />
      )}
    </section>
  );
}

function Finished({ log, notes, w, onClose }: { log: LiveAnswer[]; notes: Record<string, LiveNote>; w: Assignment | null; onClose: () => void }) {
  // One entry per question version: his last answer counts.
  const last = Object.values(Object.fromEntries(log.map((a) => [a.question_key, a])));
  const right = last.filter((a) => a.correct).length;
  const tried = last.length;
  const xp = right * 10 + (tried - right) * 3;
  const stars = Math.min(5, Math.max(tried ? 1 : 0, Math.round((right / Math.max(tried, 1)) * 5)));
  const challenges = last.filter((a) => a.correct && a.question_key.endsWith(".challenge")).length;
  return (
    <div className={`${card} text-center`}>
      <p className="text-5xl" aria-hidden>🏆</p>
      <h2 className="mt-2 text-2xl font-semibold">Lesson complete!</h2>
      <p className="mt-2 text-3xl" aria-label={`${stars} out of 5 stars`}>{"⭐".repeat(stars)}<span className="opacity-25">{"⭐".repeat(5 - stars)}</span></p>
      <p className="mt-2 text-lg"><span className="font-semibold text-primary">+{xp} XP</span> · {right} right out of {tried} answered{challenges ? ` · 🔥 ${challenges} Challenge${challenges > 1 ? "s" : ""} cracked` : ""}</p>
      <p className="mt-1 text-sm text-muted-foreground">Every answer helps William plan your next lesson. Great thinking today!</p>
      <div className="text-left"><SharedNotes notes={Object.values(notes).filter((n) => n.shared && n.body.trim())} w={w} /></div>
      <button type="button" onClick={onClose} className={`${btn} mt-4`}>Back to my dashboard</button>
    </div>
  );
}

function SharedNotes({ notes, w, earlier = false }: { notes: LiveNote[]; w: Assignment | null; earlier?: boolean }) {
  if (!notes.length) return null;
  const num = (k: string) => (w ? w.questions.findIndex((q) => q.id === k.split(".")[0]) + 1 : 0);
  const sorted = [...notes].sort((a, b) => num(a.question_key) - num(b.question_key));
  return (
    <details className="mt-6" open={!earlier}>
      <summary className="min-h-[44px] cursor-pointer py-2 font-medium">{earlier ? `Earlier notes from William (${notes.length})` : "William's notes for you"}</summary>
      <ul className="space-y-2">
        {sorted.map((n) => (
          <li key={n.question_key} className={`${card} text-sm`}>
            <span className="text-muted-foreground">Question {num(n.question_key)}{n.question_key.includes(".") ? ` (${n.question_key.split(".")[1]})` : ""}: </span>
            <span className="whitespace-pre-line"><Maths text={n.body} /></span>
          </li>
        ))}
      </ul>
    </details>
  );
}
