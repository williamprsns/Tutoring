import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { supabase } from "./supabase";
import type { Assignment, Choice, LiveMark, LiveNote, LiveSession, Question, ShownVisual, Variant, VisualRow } from "./types";
import { btn, btnGhost, card, ErrorNote, input, Loading, Shell } from "./ui";
import { ARCADE, gameTopics, topicByKey, topicTitle } from "./data";
import { GameTopics } from "./GameTopics";
import { ISEB_CLASS } from "./Insights";
import { Pic } from "./Pic";
import { Maths } from "./Maths";
import { fieldsFromParams, paramsFromFields, Visual, VISUAL_KINDS } from "./Visual";
import { fitVisual, type QText } from "./fit";
import { PupilScreen } from "./LivePupil";
import { clock, keyOf, nextStep, orderOf, SECTIONS, stamp, useLive, useNow, VARIANT_LABEL, versionOf, useSessionNotes } from "./live";

type Rag = "red" | "amber" | "green";
/** The words, options and picture of the version on screen, for fitting a visual's numbers to it. */
const qText = (q: Question, variant: Variant): QText => { const v = versionOf(q, variant); return { prompt: v.prompt, options: v.options, pic: v.pic }; };

type VYears = Partial<Record<Variant, number | null>> & { iseb?: Partial<Record<Variant, boolean>> };
const RAG_BTN: Record<Rag, string> = { red: "bg-red-700 text-white", amber: "bg-amber-400 text-amber-950", green: "bg-emerald-700 text-white" };
const RAG_DOT: Record<Rag, string> = { red: "bg-red-600", amber: "bg-amber-400", green: "bg-emerald-600" };
const VARIANTS: Variant[] = ["steps", "core", "challenge"];
const VARIANT_HELP: Record<Variant, string> = { steps: "easier, with steps", core: "the question as set", challenge: "harder" };
const QUICK_MS = 60_000;
const STALE_MS = 15_000;

const subjectOf = (topic?: string | null) => (topic ? topicByKey.get(topic)?.subject ?? "Other" : "Other");

/**
 * William's console for a live lesson. He picks the question and its version (Steps, Core or Challenge),
 * reveals hints one at a time, shows visuals and games on the pupil's screen, watches him work (split view),
 * marks red/amber/green, and writes notes he can share. A practice run does the same against his own "View as" tab
 * and never touches the pupil's record.
 */
export function LiveTutor({ studentId, assignmentId }: { studentId: string; assignmentId: string }) {
  const [, navigate] = useLocation();
  const [w, setW] = useState<Assignment | null>(null);
  const [key, setKey] = useState<Record<string, string>>({});
  const [name, setName] = useState("him");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [past, setPast] = useState<LiveSession[]>([]);
  const [practiceRun, setPracticeRun] = useState(false);
  /** A draft lesson's questions can only be tried in a practice run until the lesson is booked. */
  const [draft, setDraft] = useState(false);
  const [looked, setLooked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visuals, setVisuals] = useState<VisualRow[]>([]);
  const [links, setLinks] = useState<{ question_id: string; visual_id: string; sort_order: number }[]>([]);
  const [split, setSplit] = useState(true);
  /** Year each version is pitched at, from the question bank (by bank ID, or by matching the wording for older work). */
  const [bankYears, setBankYears] = useState<{ byId: Map<string, VYears>; byPrompt: Map<string, VYears> }>({ byId: new Map(), byPrompt: new Map() });
  const { session, setSession, responses, notes, setNotes, log, marks, setMarks, presence } = useLive(sessionId, { tutor: true });
  const general = useSessionNotes(sessionId);
  const now = useNow();
  const noteTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [noteState, setNoteState] = useState<"" | "saving" | "saved" | "error">("");

  async function loadAssignment() {
    const [a, k] = await Promise.all([
      supabase.from("assignments").select("*").eq("id", assignmentId).maybeSingle(),
      supabase.from("assignment_keys").select("answers").eq("assignment_id", assignmentId).maybeSingle(),
    ]);
    setW(a.data as Assignment | null);
    setKey((k.data?.answers as Record<string, string>) ?? {});
    return a.data as Assignment | null;
  }
  async function loadVisuals() {
    const [v, l] = await Promise.all([
      supabase.from("visuals").select("*").order("title"),
      supabase.from("visual_links").select("question_id, visual_id, sort_order").eq("assignment_id", assignmentId),
    ]);
    setVisuals((v.data as VisualRow[] | null) ?? []);
    setLinks((l.data as typeof links | null) ?? []);
  }
  useEffect(() => {
    void loadAssignment();
    void loadVisuals();
    supabase.from("bank_questions").select("id, prompt, year_core, iseb_core, steps, challenge").then(({ data }) => {
      const byId = new Map<string, VYears>(), byPrompt = new Map<string, VYears>();
      for (const b of (data as { id: string; prompt: string; year_core: number | null; iseb_core: boolean; steps: { year?: number; iseb?: boolean } | null; challenge: { year?: number; iseb?: boolean } | null }[] | null) ?? []) {
        const y: VYears = { core: b.year_core, steps: b.steps?.year ?? null, challenge: b.challenge?.year ?? null, iseb: { core: b.iseb_core, steps: !!b.steps?.iseb, challenge: !!b.challenge?.iseb } };
        byId.set(b.id, y); byPrompt.set(b.prompt.trim(), y);
      }
      setBankYears({ byId, byPrompt });
    });
    supabase.from("profiles").select("display_name").eq("id", studentId).maybeSingle().then(({ data }) => setName(data?.display_name?.split(" ")[0] ?? "him"));
    supabase.from("live_sessions").select("*").eq("assignment_id", assignmentId).order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => {
        const rows = (data as LiveSession[] | null) ?? [];
        setPast(rows.filter((s) => s.status === "ended"));
        setSessionId(rows.find((s) => s.status === "live")?.id ?? null);
        setLooked(true);
      });
  }, [assignmentId, studentId]);

  async function start(practice: boolean) {
    if (!w?.questions.length) return;
    setPracticeRun(false); // the tick never carries over to the next lesson
    setError(null);
    const q = w.questions[0];
    const { data, error: e } = await supabase.from("live_sessions")
      .insert({ student_id: studentId, assignment_id: assignmentId, question_id: q.id, stage: "ready", practice, pen: !!q.pen, lesson_id: w.lesson_id ?? null }).select("*").single();
    if (e || !data) { setError("Couldn't start the lesson. Try again."); return; }
    setSession(data as LiveSession);
    setSessionId((data as LiveSession).id);
  }

  async function update(patch: Partial<LiveSession>) {
    if (!session) return;
    setSession({ ...session, ...patch, updated_at: new Date().toISOString() });
    const { error: e } = await supabase.from("live_sessions").update(patch).eq("id", session.id);
    setError(e ? "That change didn't reach his screen. Try again." : null);
  }
  const goTo = (qs: Question[], question_id: string, variant: Variant) => {
    const q = qs.find((x) => x.id === question_id);
    // A visual on his screen follows the question: same visual, the new version's numbers. It stays when you change
    // version, or move to a question it's recommended for; it comes off if it can't fit the new numbers.
    const cur = session?.visual ?? null;
    let visual: ShownVisual | null = null;
    if (cur && q && (question_id === session?.question_id || links.some((l) => l.question_id === question_id && l.visual_id === cur.id))) {
      const base = visuals.find((v) => v.id === cur.id)?.params ?? cur.params;
      const f = fitVisual(cur.kind, base, qText(q, variant));
      visual = f.params ? { ...cur, params: f.params, reveal: false } : null;
    }
    // A game that had the screen to itself makes way for the question; one placed under a question stays.
    const game = session?.stage === "game" ? { game: null } : {};
    return update({ stage: "question", choices: null, explain: false, ...game, question_id, variant, hints_shown: 0, question_started_at: new Date().toISOString(), visual, pen: !!(q && versionOf(q, variant).pen) });
  };

  const offer = (choices: Choice[]) => update({ stage: "choice", choices, explain: false, visual: null, game: null });
  const playGame = (slug: string) => update({ stage: "game", game: slug, choices: null, explain: false, visual: null });
  const clearScreen = () => update({ stage: "ready", game: null, choices: null, explain: false, visual: null });

  async function saveRag(qid: string, rag: Rag | null) {
    if (!session) return;
    setMarks((m) => ({ ...m, [qid]: { session_id: session.id, question_id: qid, rag, updated_at: new Date().toISOString() } as LiveMark }));
    const a = await supabase.from("live_marks").upsert({ session_id: session.id, question_id: qid, rag, updated_at: new Date().toISOString() });
    // A real lesson's marks also go on the Teach page; a practice run's stay inside the practice run.
    const b = session.practice ? { error: null } : await supabase.from("question_notes").upsert({ assignment_id: assignmentId, question_id: qid, rag });
    setError(a.error || b.error ? "That mark didn't save. Try again." : null);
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


  async function end() {
    if (!session) return;
    const at = new Date().toISOString();
    await update({ status: "ended", ended_at: at, visual: null, game: null });
    // A real lesson covers its question set, so it leaves his To do. Points come from the questions he answered
    // (see pupil_progress), so the set's own points aren't added on top.
    if (!session.practice) await supabase.from("assignments").update({ status: "done", completed_at: at }).eq("id", assignmentId).neq("status", "done");
    navigate(`/tutor/${studentId}/lesson/${session.id}`);
  }

  const groups = useMemo(() => {
    const g: { subject: string; items: { id: string; n: number; label?: string }[] }[] = [];
    w?.questions.forEach((q, i) => {
      const s = q.loop ? `Round ${q.loop}` : w.questions.some((x) => x.loop) ? (i ? "Extra" : "Warm-up") : subjectOf(q.topic);
      const last = g[g.length - 1];
      if (last?.subject === s) last.items.push({ id: q.id, n: i + 1, label: q.label }); else g.push({ subject: s, items: [{ id: q.id, n: i + 1, label: q.label }] });
    });
    return g;
  }, [w]);

  const back = { href: `/tutor/${studentId}`, label: name === "him" ? "Back" : name };
  if (!w || !looked) return <Shell back={back}><Loading /></Shell>;

  if (!session || session.status === "ended") {
    return (
      <Shell title={`Live: ${w.title}`} back={back}>
        <DraftCheck lessonId={w.lesson_id ?? null} onDraft={(d) => { setDraft(d); if (d) setPracticeRun(true); }} />
        <PlanNotes lessonId={w.lesson_id ?? null} />
        {draft && <p className="mt-3 rounded-md border border-dashed border-slate-400 p-3 text-sm">This lesson is a draft, so {name} can't see it. You can run it as a practice run; book it on the Plan tab to teach it live.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={btn} onClick={() => void start(draft || practiceRun)}>{draft || practiceRun ? "Start practice run" : `Start live lesson with ${name}`}</button>
          {!draft && <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={practiceRun} onChange={(e) => setPracticeRun(e.target.checked)} />Practice run</label>}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{name} doesn't press anything: the lesson opens on his dashboard, and his screen stays clear until you put something on it. {w.questions.length} questions.{practiceRun ? ` Practice run: you answer as ${name} in "View as ${name}" (second tab). It's labelled "Practice run" in his Work tab, counts like a real lesson, and you can remove its data there.` : ""}</p>
        <ErrorNote text={error} />
        {past.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 font-medium">Earlier lessons</h2>
            <ul className="space-y-2">
              {past.map((s) => (
                <li key={s.id}><Link href={`/tutor/${studentId}/lesson/${s.id}`} className={`${card} flex min-h-[44px] items-center justify-between hover:border-ring`}>
                  <span>{new Date(s.created_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="text-sm text-muted-foreground">{s.practice ? (s.undone_at ? "Practice run (undone)" : "Practice run") : "Lesson"} · summary →</span>
                </Link></li>
              ))}
            </ul>
          </section>
        )}
      </Shell>
    );
  }

  const idx = Math.max(0, w.questions.findIndex((q) => q.id === session.question_id));
  const q = w.questions[idx];
  const v = versionOf(q, session.variant);
  const fromBank = (q.bank_id && bankYears.byId.get(q.bank_id)) || bankYears.byPrompt.get(q.prompt.trim()) || {};
  const yearOf = (x: Variant) => (x === "core" ? q.year : q[x]?.year) ?? fromBank[x] ?? null;
  const isebOf = (x: Variant) => (x === "core" ? q.iseb : q[x]?.iseb) ?? fromBank.iseb?.[x] ?? false;
  const qkey = keyOf(q.id, session.variant);
  const r = responses[qkey];
  const note = notes[qkey];
  const elapsed = Math.max(0, now - new Date(session.question_started_at).getTime());
  const hints = v.hints ?? [];
  const stage = session.stage;
  const next = nextStep(w.questions, session);
  const nextQ = next?.kind === "question" ? next.q : null;
  const prevQ = w.questions[idx - 1];
  const sends = log.filter((a) => a.question_key === qkey);
  const lastSend = sends[sends.length - 1];
  const suggested: Variant = lastSend?.correct === true ? (lastSend.ms != null && lastSend.ms < QUICK_MS ? "challenge" : "core") : lastSend?.correct === false ? "steps" : "core";
  const why = lastSend?.correct === true ? (suggested === "challenge" ? "right and quick" : "right, took a while") : lastSend?.correct === false ? "not right this time" : "no answer marked yet";
  /** The first question of a lesson, or one after a game or a choice, starts on Core. */
  const suggestedNext: Variant = stage === "question" && nextQ && (suggested === "core" || nextQ[suggested]) ? suggested : "core";
  const afterGame = next?.kind === "game" ? nextStep(w.questions, { ...session, stage: "game" }) : null;
  const lastPerKey = Object.values(Object.fromEntries(log.map((a) => [a.question_key, a])));
  const right = lastPerKey.filter((x) => x.correct).length;
  const rag = marks[q.id]?.rag ?? null;
  const recommended = links.filter((l) => l.question_id === q.id).sort((a, b) => a.sort_order - b.sort_order).map((l) => visuals.find((x) => x.id === l.visual_id)).filter(Boolean) as VisualRow[];

  // What his screen is doing right now.
  const seen = presence ? now - new Date(presence.seen_at).getTime() : Infinity;
  const game = presence && seen <= STALE_MS && presence.tool && (presence.tool as { kind?: string }).kind === "game" ? (presence.tool as unknown as GameState) : null;
  const status: { dot: string; text: string; value?: string } = game ? { dot: "🎮", text: `${name} is playing ${game.title}` }
    : seen > STALE_MS
    ? { dot: "🔴", text: `His screen isn't connected${presence ? ` (last seen ${stamp(presence.seen_at)}${presence.page ? `, on ${presence.page}` : ""})` : ""}` }
    : presence!.page !== "live lesson" ? { dot: "🟠", text: presence!.page.startsWith("live lesson") ? `${name} has switched to another tab or app` : `He's on ${presence!.page}, not the lesson` }
    : stage === "ready" ? { dot: "🟢", text: `${name} is here. Nothing is on his screen yet.` }
    : stage === "choice" ? { dot: "🟢", text: `${name} is choosing between two questions` }
    : stage === "game" ? { dot: "🟢", text: `${name}'s game is loading` }
    : presence!.question_key !== qkey ? { dot: "🟡", text: "His screen is loading this question" }
    : r?.draft?.trim() && r.draft !== r.answer ? { dot: "🟢", text: v.type === "choice" ? `${name} has selected: ` : `${name} is typing: `, value: r.draft }
    : sends.length ? { dot: "🟢", text: `${name} has sent an answer. Your move.` }
    : { dot: "🟢", text: `${name} is looking at the question` };

  const nextCard = (
    <section className={card} aria-label="Next">
      <p className="text-sm font-medium">{!next ? "That was the last one" : next.kind === "game" ? "Next: finish the round with a game" : next.kind === "choice" ? "Next: he picks one of two" : `${stage === "ready" ? "Put up" : "Next:"} Q${w.questions.indexOf(next.q) + 1}${next.q.label ? `, ${next.q.label}` : ""}`}</p>
      {nextQ && (
        <>
          <p className="mt-1 text-xs text-muted-foreground">Suggested: {VARIANT_LABEL[suggestedNext]}{stage === "question" ? ` (${why})` : ""}</p>
          <div className="mt-2 grid grid-cols-3 gap-1">
            {VARIANTS.map((x) => {
              const has = x === "core" || !!nextQ[x];
              return (
                <button key={x} type="button" disabled={!has} onClick={() => void goTo(w.questions, nextQ.id, x)}
                  className={`min-h-[44px] rounded-md border text-sm ${x === suggestedNext ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border bg-card"} disabled:opacity-40`}>{VARIANT_LABEL[x]}</button>
              );
            })}
          </div>
        </>
      )}
      {next?.kind === "choice" && <OfferRow questions={w.questions} start={next.choices} onOffer={(c) => void offer(c)} />}
      {next?.kind === "game" && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={btn} onClick={() => void playGame(next.slug)}>{ARCADE.find((g) => g.slug === next.slug)?.emoji} Put {ARCADE.find((g) => g.slug === next.slug)?.title ?? "the game"} on his screen</button>
          {afterGame && <button type="button" className="min-h-[44px] px-2 text-sm underline" onClick={() => void (afterGame.kind === "choice" ? offer(afterGame.choices) : afterGame.kind === "question" ? goTo(w.questions, afterGame.q.id, "core") : clearScreen())}>Skip the game</button>}
        </div>
      )}
      {stage === "question" && prevQ && <button type="button" className="mt-2 min-h-[44px] text-sm underline" onClick={() => void goTo(w.questions, prevQ.id, "core")}>← Back to Q{idx}</button>}
      {stage !== "question" && <button type="button" className="mt-2 min-h-[44px] text-sm underline" onClick={() => void goTo(w.questions, q.id, session.variant)}>← {stage === "ready" ? "Put" : "Back to"} Q{idx + 1}{stage === "ready" ? " on his screen" : ""}</button>}
    </section>
  );

  const panel = (
    <div className="space-y-4">
      {game && !split && <GameMirror g={game} name={name} />}
      {stage !== "question" && (
        <section className={card} aria-label="On his screen">
          <p className="text-sm" aria-live="polite"><span aria-hidden>{status.dot} </span>{status.text}</p>
          {stage === "choice" && <p className="mt-2 text-sm text-muted-foreground">On offer: {(session.choices ?? []).map((c) => w.questions.find((x) => x.id === c.q)?.label ?? c.q).join(" or ")}. The one he taps opens by itself.</p>}
          {stage === "game" && session.game && <GameLive studentId={session.student_id} game={session.game} since={session.created_at} practice={session.practice} />}
        </section>
      )}
      {stage !== "question" && nextCard}
      {stage === "question" && <>
      <section className={card} aria-label="Current question">
        <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Version on his screen">
          {VARIANTS.map((x) => {
            const has = x === "core" || !!q[x];
            return (
              <button key={x} type="button" disabled={!has} aria-pressed={session.variant === x} onClick={() => void goTo(w.questions, q.id, x)}
                className={`min-h-[44px] flex-1 rounded-md border px-2 text-sm ${session.variant === x ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border bg-card"} disabled:opacity-40`}>
                {VARIANT_LABEL[x]}{has && yearOf(x) ? <span className="ml-1 rounded bg-background/80 px-1 text-xs font-semibold text-foreground">Y{yearOf(x)}</span> : null}{has && isebOf(x) ? <span className={`ml-1 rounded border px-1 text-xs font-semibold ${ISEB_CLASS}`}>ISEB</span> : null}<span className="block text-xs opacity-80">{VARIANT_HELP[x]}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">{topicTitle(q.topic)}{q.added_live ? " · added during a lesson" : ""}</p>
        <p className="mt-1 whitespace-pre-line text-lg font-medium">{idx + 1}. <Maths text={v.prompt} /></p>
        {!split && <Pic spec={v.pic} />}
        {v.widget && <p className="mt-1 text-sm text-muted-foreground">{v.widget.kind === "pick" ? `He taps numbers on a grid (${v.widget.from} to ${v.widget.to}).` : v.widget.kind === "tree" ? `He builds a factor tree for ${v.widget.root}.` : v.widget.kind === "fill" ? `${v.widget.predict ? "He predicts a number, then" : "He"} finishes the sentence by tapping words.` : v.widget.kind === "order" ? `He puts ${v.widget.items.length} steps in order.` : v.widget.kind === "sort" ? `He sorts ${v.widget.items.length} items into ${v.widget.groups.join(" / ")}.` : v.widget.kind === "match" ? `He fills the slots for ${v.widget.groups.map((g) => `${g.name} (${g.slots})`).join(", ")}. A card can be used more than once.` : v.widget.kind === "boxes" ? `He fills in ${v.widget.ask.length} answer boxes.` : v.widget.kind === "primetest" ? `He finds the square numbers ${v.widget.n} sits between, then taps the primes to test.` : `He builds factor trees for ${v.widget.roots.join(" and ")}, then types the answer.`}</p>}
        {v.options && <p className="mt-1 text-sm text-muted-foreground">{v.options.map((o, i) => <span key={o}>{i ? " · " : ""}<Maths text={o} /></span>)}</p>}
        <p className="mt-3 text-sm"><span className="text-muted-foreground">Answer:</span> <span className="font-semibold">{key[qkey] ? <Maths text={key[qkey]} /> : "(you judge)"}</span></p>
        <label className="mt-3 flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5" checked={session.pen} onChange={(e) => void update({ pen: e.target.checked })} />
          Pen and paper allowed (shows a green label on his screen)
        </label>

        <div className="mt-3">
          <p className="text-sm font-medium">{hints.length ? `Hints on his screen: ${session.hints_shown}/${hints.length}` : "No hints on this version. If he's stuck, switch to Steps."}</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
            {hints.map((h, i) => <li key={i} className={i < session.hints_shown ? "" : "text-muted-foreground"}><Maths text={h} />{i < session.hints_shown ? " ✓ shown" : ""}</li>)}
          </ol>
          {hints.length > 0 && <div className="mt-2 flex gap-2">
            <button type="button" className={btnGhost} disabled={session.hints_shown >= hints.length} onClick={() => void update({ hints_shown: session.hints_shown + 1 })}>Show next hint</button>
            {session.hints_shown > 0 && <button type="button" className="min-h-[44px] px-2 text-sm underline" onClick={() => void update({ hints_shown: session.hints_shown - 1 })}>Hide last hint</button>}
          </div>}
        </div>
      </section>

      <section className={card} aria-label="His answers">
        <p className="text-sm" aria-live="polite"><span aria-hidden>{status.dot} </span>{status.text}{status.value ? <span className="font-medium"><Maths text={status.value} /></span> : null}</p>
        {sends.length > 0 && (
          <ol className="mt-2 space-y-1 text-sm" aria-label="Every answer he sent">
            {sends.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-2 border-t border-border pt-1">
                <span className="font-mono text-muted-foreground">{stamp(a.at)}</span>
                <span>{name} sent <span className="font-medium"><Maths text={a.answer} /></span></span>
                <span>{a.correct === true ? "✅" : a.correct === false ? "❌" : "(you judge)"}</span>
                {a.ms != null && <span className="text-muted-foreground">after {clock(a.ms)}</span>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <VisualsPanel session={session} q={q} n={idx + 1} recommended={recommended} library={visuals} assignmentId={assignmentId}
        onShow={(vis) => void update({ visual: vis })} onSaved={loadVisuals} tool={presence?.tool ?? null} />

      <section className={card} aria-label="Mark and note">
        <p className="mb-2 text-sm font-medium">Mark Q{idx + 1}{session.practice ? " (practice run)" : ""}</p>
        <div className="flex gap-1" role="group" aria-label={`Mark question ${idx + 1}`}>
          {(["red", "amber", "green"] as Rag[]).map((x) => (
            <button key={x} type="button" aria-pressed={rag === x} onClick={() => void saveRag(q.id, rag === x ? null : x)}
              className={`min-h-[44px] flex-1 rounded-md border text-sm capitalize ${rag === x ? `${RAG_BTN[x]} border-transparent font-medium` : "border-border bg-card"}`}>{x}</button>
          ))}
        </div>
        <NoteBox key={qkey} label={`Note on this version (${VARIANT_LABEL[session.variant]})`} note={note} state={noteState}
          save={(body, shared) => saveNote(qkey, { body, shared })} />
      </section>

      {nextCard}
      </>}

      <OfferTwo key={session.question_id} questions={w.questions} done={lastPerKey.map((a) => a.question_key.split(".")[0])} onOffer={(c) => void offer(c)} />

      <section className={card} aria-label="Lesson notes">
        <label className="block text-sm font-medium">General lesson notes (only you see these)
          <textarea rows={4} value={general.body} onChange={(e) => general.setBody(e.target.value)}
            placeholder="What to improve, what to change next time, how he's feeling…" className="mt-1 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm font-normal outline-none focus:border-ring" />
        </label>
        <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{general.state === "saving" ? "Saving…" : general.state === "saved" ? "Saved" : general.state === "error" ? "Didn't save" : ""}</p>
      </section>

      {stage === "question" && <ScreenOrder layout={session.layout} visualOn={!!session.visual} gameOn={!!session.game} save={(layout) => update({ layout })} />}

      <AddQuestion w={w} assignmentId={assignmentId} keyMap={key} onAdded={async (id) => { const fresh = await loadAssignment(); void goTo(fresh?.questions ?? w.questions, id, "core"); }} />

      <section className={card} aria-label="Game on his screen">
        <p className="mb-2 text-sm font-medium">Put a game on his screen</p>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Game" className={`${input} mt-0 w-auto`} value={session.game ?? ""} onChange={(e) => void (!e.target.value ? (stage === "game" ? clearScreen() : update({ game: null })) : stage === "question" ? update({ game: e.target.value }) : playGame(e.target.value))}>
            <option value="">No game</option>
            {ARCADE.map((g) => <option key={g.slug} value={g.slug}>{g.emoji} {g.title} ({gameTopics(g.slug).map((t) => t.title).join(", ")})</option>)}
          </select>
          {session.game && <button type="button" className={btnGhost} onClick={() => void (stage === "game" ? clearScreen() : update({ game: null }))}>Take it off his screen</button>}
          {session.game && stage === "question" && <button type="button" className={btnGhost} onClick={() => void playGame(session.game!)}>Show only the game</button>}
        </div>
        {session.game && <GameTopics slug={session.game} label="This game practises" className="mt-2" />}
        {session.game && <GameLive studentId={session.student_id} game={session.game} since={session.created_at} practice={session.practice} />}
        <p className="mt-1 text-xs text-muted-foreground">With a question up, it plays underneath; drag it to the top in "His screen" above, or show only the game.</p>
      </section>

    </div>
  );

  return (
    <Shell back={back} wide={split}>
      {/* Top bar: where we are, his status, the thinking clock, and the controls that affect his screen. */}
      <div className="sticky top-0 z-30 -mx-4 mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-background px-4 py-2 text-sm">
        <span className="font-medium">{session.practice ? "Practice run" : <><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden />Live with {name}</>}</span>
        <span>{stage === "ready" ? "Screen clear" : stage === "choice" ? "He's choosing" : stage === "game" ? "Game" : `Q${idx + 1}/${w.questions.length} · ${VARIANT_LABEL[session.variant]}`}</span>
        {stage === "question" && <><span className="rounded-md bg-card px-2 font-mono text-xl tabular-nums" role="timer" aria-label={`Thinking time ${clock(elapsed)}`}>⏱ {clock(elapsed)}</span>
        <button type="button" className="min-h-[40px] rounded-md border border-border px-3" aria-pressed={session.timer_visible} onClick={() => void update({ timer_visible: !session.timer_visible })}>
          {session.timer_visible ? "Hide clock from him" : "Show clock to him"}
        </button></>}
        {(stage === "question" || stage === "game") && <button type="button" className={`min-h-[40px] rounded-md border px-3 ${session.explain ? "border-amber-400 bg-amber-100 font-medium text-amber-950" : "border-border"}`} aria-pressed={session.explain} onClick={() => void update({ explain: !session.explain })}>{session.explain ? "Stop asking him to explain" : "🗣 Ask him to explain"}</button>}
        {stage !== "ready" && <button type="button" className="min-h-[40px] rounded-md border border-border px-3" onClick={() => void clearScreen()}>Clear his screen</button>}
        <button type="button" className="hidden min-h-[40px] rounded-md border border-border px-3 lg:inline-block" aria-pressed={split} onClick={() => setSplit(!split)}>{split ? "Hide his screen" : "Show his screen"}</button>
        <span className="text-muted-foreground"><span aria-hidden>{status.dot}</span> {right}/{lastPerKey.length} right</span>
        <button type="button" className="ml-auto min-h-[40px] rounded-md border border-red-300 px-3 text-red-800" onClick={() => void end()}>End {session.practice ? "practice" : "lesson"}</button>
      </div>
      <ErrorNote text={error} />

      <nav aria-label="Questions" className="mb-4 space-y-2">
        {groups.map((g) => (
          <div key={`${g.subject}-${g.items[0].n}`} className="flex flex-wrap items-center gap-1">
            <span className="w-20 shrink-0 text-xs text-muted-foreground">{g.subject}</span>
            {g.items.map(({ id, n, label }) => {
              const mk = marks[id]?.rag;
              const answered = VARIANTS.map((x) => lastPerKey.find((a) => a.question_key === keyOf(id, x))).filter(Boolean);
              const ok = answered.some((x) => x!.correct) ? "✓" : answered.length ? "✗" : "";
              return (
                <button key={id} type="button" onClick={() => void goTo(w.questions, id, "core")} aria-current={id === q.id && stage === "question" ? "true" : undefined}
                  title={label} aria-label={`Question ${n}${label ? `, ${label}` : ""}${mk ? `, marked ${mk}` : ""}${ok === "✓" ? ", right" : ok === "✗" ? ", not right" : ""}`}
                  className={`relative min-h-[36px] min-w-[36px] rounded border px-1 text-xs ${id === q.id && stage === "question" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-ring"}`}>
                  {n}{ok && <span aria-hidden className="ml-0.5">{ok}</span>}
                  {mk && <span aria-hidden className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full ${RAG_DOT[mk]}`} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <PlanNotes lessonId={w.lesson_id ?? null} folded />

      {split ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-label="His screen" className="rounded-lg border-2 border-dashed border-sky-400 p-3 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-sky-800">His screen, live · {status.dot} {presence && seen <= STALE_MS ? presence.page : "not connected"}</p>
            {game ? <GameMirror g={game} name={name} /> : <PupilScreen w={w} session={session} responses={responses} notes={notes} mirror presence={presence} />}
          </section>
          {panel}
        </div>
      ) : panel}
    </Shell>
  );
}

function VisualsPanel({ session, q, n, recommended, library, assignmentId, onShow, onSaved, tool }: {
  session: LiveSession; q: Question; n: number; recommended: VisualRow[]; library: VisualRow[]; assignmentId: string;
  onShow: (v: ShownVisual | null) => void; onSaved: () => Promise<void>; tool: Record<string, unknown> | null;
}) {
  const [pick, setPick] = useState("");
  const [adding, setAdding] = useState(false);
  const shown = session.visual;
  // Every visual opens with the numbers of the version on his screen.
  const fitFor = (v: VisualRow) => fitVisual(v.kind, v.params, qText(q, session.variant));
  const show = (v: VisualRow) => onShow({ id: v.id, title: v.title, kind: v.kind, params: fitFor(v).params ?? v.params, reveal: false });
  const tree = tool && tool.kind === "factortree" ? (tool.done ? "finished ✓" : "filling it in…") : null;
  return (
    <section className={card} aria-label="Visuals">
      <p className="mb-2 text-sm font-medium">Visuals for Q{n}</p>
      {shown && (
        <div className="mb-3 rounded-md border border-sky-300 bg-sky-50 p-2 text-sm">
          <p>On his screen: <span className="font-medium">{shown.title}</span>{tree ? ` · factor tree ${tree}` : ""}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btnGhost} aria-pressed={!!shown.reveal} onClick={() => onShow({ ...shown, reveal: !shown.reveal })}>{shown.reveal ? "Hide working" : "Show working"}</button>
            <button type="button" className={btnGhost} onClick={() => onShow(null)}>Take it off his screen</button>
          </div>
          <TuneShown shown={shown} onShow={onShow} />
          {tool && tool.kind === "tune" && <p className="mt-2 text-xs">He's changed the numbers on his screen (see his screen on the left).</p>}
        </div>
      )}
      {recommended.length > 0 ? (
        <ul className="space-y-1">
          {recommended.map((v) => { const f = fitFor(v); return (
            <li key={v.id} className="flex items-center justify-between gap-2 text-sm">
              <span>⭐ {v.title}{!f.params && <span className="block text-xs text-muted-foreground">Doesn't fit this version: {"reason" in f ? f.reason : ""}</span>}</span>
              <button type="button" className={shown?.id === v.id ? btnGhost : btn} onClick={() => show(v)} disabled={shown?.id === v.id}>{shown?.id === v.id ? "Showing" : "Show him"}</button>
            </li>
          ); })}
        </ul>
      ) : <p className="text-sm text-muted-foreground">No recommended visuals yet.</p>}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-sm">From the library
          <select className={`${input} w-auto`} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Choose a visual…</option>
            <optgroup label="Your visuals">{library.filter((v) => v.kind !== "phet").map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
            <optgroup label="PhET simulations">{library.filter((v) => v.kind === "phet").map((v) => <option key={v.id} value={v.id}>{v.title.replace(/^PhET:\s*/, "")}</option>)}</optgroup>
          </select>
        </label>
        <button type="button" className={btnGhost} disabled={!pick} onClick={() => { const v = library.find((x) => x.id === pick); if (v) show(v); }}>Show him</button>
        <button type="button" className={btnGhost} disabled={!pick || recommended.some((r) => r.id === pick)} onClick={async () => {
          await supabase.from("visual_links").insert({ assignment_id: assignmentId, question_id: q.id, visual_id: pick, sort_order: recommended.length });
          await onSaved();
        }}>Recommend for Q{n}</button>
      </div>
      <button type="button" className="mt-2 min-h-[44px] text-sm underline" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? "Close" : "+ Add a custom visual"}</button>
      {adding && <CustomVisual qid={q.id} assignmentId={assignmentId} order={recommended.length} onDone={async (v) => { await onSaved(); setAdding(false); if (v) show(v); }} />}
    </section>
  );
}

/** Change the numbers of the visual on his screen; each change reaches him within a few seconds. */
function TuneShown({ shown, onShow }: { shown: ShownVisual; onShow: (v: ShownVisual | null) => void }) {
  const spec = VISUAL_KINDS.find((k) => k.kind === shown.kind);
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>(() => fieldsFromParams(shown.kind, shown.params));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { setVals(fieldsFromParams(shown.kind, shown.params)); }, [shown.id, shown.kind]);
  if (!spec || ["note", "factortree"].includes(shown.kind)) return null;
  const change = (next: Record<string, string>) => {
    setVals(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onShow({ ...shown, params: paramsFromFields(shown.kind, next, shown.params) }), 500);
  };
  return (
    <div className="mt-2">
      <p className="text-xs text-muted-foreground">It uses this version's numbers, and follows when you change version.</p>
      <button type="button" className="min-h-[40px] text-sm underline" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Done changing numbers" : "Change its numbers for this question"}</button>
      {open && (
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {spec.fields.map((f) => (
            <label key={f.key} className="text-sm">{f.label}
              <input className={input} value={vals[f.key] ?? ""} inputMode={f.kind === "number" ? "decimal" : "text"} onChange={(e) => change({ ...vals, [f.key]: e.target.value })} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function CustomVisual({ qid, assignmentId, order, onDone }: { qid: string; assignmentId: string; order: number; onDone: (v: VisualRow | null) => Promise<void> }) {
  const [kind, setKind] = useState(VISUAL_KINDS[0].kind);
  const [title, setTitle] = useState("");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [link, setLink] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const spec = VISUAL_KINDS.find((k) => k.kind === kind)!;
  const params = paramsFromFields(kind, vals);
  async function save() {
    if (!title.trim()) { setErr("Give it a title."); return; }
    const { data, error } = await supabase.from("visuals").insert({ title: title.trim(), kind, params }).select("*").single();
    if (error || !data) { setErr("Couldn't save it. Try again."); return; }
    if (link) await supabase.from("visual_links").insert({ assignment_id: assignmentId, question_id: qid, visual_id: (data as VisualRow).id, sort_order: order });
    await onDone(data as VisualRow);
  }
  return (
    <div className="mt-2 space-y-2 rounded-md border border-border p-3">
      <label className="block text-sm">Kind
        <select className={input} value={kind} onChange={(e) => { setKind(e.target.value); setVals({}); }}>
          {VISUAL_KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}
        </select>
      </label>
      <label className="block text-sm">Title<input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Bar model: 2/3 of 12" /></label>
      {spec.fields.map((f) => (
        <label key={f.key} className="block text-sm">{f.label}
          <input className={input} value={vals[f.key] ?? ""} inputMode={f.kind === "number" ? "decimal" : "text"} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
        </label>
      ))}
      <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={link} onChange={(e) => setLink(e.target.checked)} /> Recommend it for this question</label>
      <p className="text-xs text-muted-foreground">Preview (as he'll see it with the working hidden):</p>
      <Visual kind={kind} params={params} readOnly />
      <button type="button" className={btn} onClick={() => void save()}>Save to the library and show him</button>
      <ErrorNote text={err} />
    </div>
  );
}

function AddQuestion({ w, assignmentId, keyMap, onAdded }: { w: Assignment; assignmentId: string; keyMap: Record<string, string>; onAdded: (id: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<"number" | "text" | "choice">("number");
  const [options, setOptions] = useState("");
  const [answer, setAnswer] = useState("");
  const [pen, setPen] = useState(false);
  const [topic, setTopic] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const nextId = `q${Math.max(0, ...w.questions.map((q) => Number(q.id.replace(/\D/g, "")) || 0)) + 1}`;
  async function add() {
    setErr(null);
    if (!prompt.trim()) { setErr("Type the question."); return; }
    const opts = type === "choice" ? options.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
    if (type === "choice" && (!opts || opts.length < 2)) { setErr("Give at least two options, separated by commas."); return; }
    const q: Question = { id: nextId, prompt: prompt.trim(), type, ...(opts ? { options: opts } : {}), ...(topic ? { topic } : {}), pen, added_live: true };
    const { data: cur } = await supabase.from("assignments").select("questions").eq("id", assignmentId).maybeSingle();
    const list = (cur?.questions as Question[] | undefined) ?? w.questions;
    const a = await supabase.from("assignments").update({ questions: [...list, q] }).eq("id", assignmentId);
    const k = answer.trim() ? await supabase.from("assignment_keys").update({ answers: { ...keyMap, [nextId]: answer.trim() } }).eq("assignment_id", assignmentId) : { error: null };
    if (a.error || k.error) { setErr("Couldn't add it. Try again."); return; }
    setPrompt(""); setOptions(""); setAnswer(""); setOpen(false);
    await onAdded(nextId);
  }
  const topics = [...new Set(w.questions.map((q) => q.topic).filter(Boolean))] as string[];
  return (
    <section className={card} aria-label="Add a question">
      <button type="button" className="min-h-[44px] text-sm font-medium" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "− " : "+ "}Add a question now ({nextId.replace("q", "Q")}), straight onto his screen</button>
      {open && (
        <div className="mt-2 space-y-2">
          <label className="block text-sm">Question<textarea rows={2} className={`${input} py-2`} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. What is 2/3 of 18?" /></label>
          <label className="block text-sm">Answer type
            <select className={input} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="number">Number</option><option value="text">Words</option><option value="choice">Multiple choice</option>
            </select>
          </label>
          {type === "choice" && <label className="block text-sm">Options (comma separated)<input className={input} value={options} onChange={(e) => setOptions(e.target.value)} /></label>}
          <label className="block text-sm">Answer (leave blank to judge it yourself)<input className={input} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <label className="block text-sm">Topic
            <select className={input} value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">None</option>{topics.map((t) => <option key={t} value={t}>{topicTitle(t)}</option>)}
            </select>
          </label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={pen} onChange={(e) => setPen(e.target.checked)} /> Pen and paper allowed</label>
          <button type="button" className={btn} onClick={() => void add()}>Add and show him</button>
          <ErrorNote text={err} />
        </div>
      )}
    </section>
  );
}


/** Two questions, each with the version to offer, and the button that puts them on his screen. */
function OfferRow({ questions, start, onOffer }: { questions: Question[]; start: Choice[]; onOffer: (c: Choice[]) => void }) {
  const [vs, setVs] = useState<Record<string, Variant>>({});
  const list = start.map((c) => ({ q: c.q, v: vs[c.q] ?? c.v }));
  return (
    <div className="mt-2 space-y-2">
      {list.map((c) => {
        const q = questions.find((x) => x.id === c.q);
        if (!q) return null;
        return (
          <div key={c.q} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>Q{questions.indexOf(q) + 1} <span className="font-medium">{q.label ?? ""}</span></span>
            <select aria-label={`Version of ${q.label ?? c.q}`} className={`${input} mt-0 w-auto`} value={c.v} onChange={(e) => setVs({ ...vs, [c.q]: e.target.value as Variant })}>
              {VARIANTS.filter((x) => x === "core" || q[x]).map((x) => <option key={x} value={x}>{VARIANT_LABEL[x]}</option>)}
            </select>
          </div>
        );
      })}
      <button type="button" className={btn} disabled={list.length !== 2 || list[0].q === list[1].q} onClick={() => onOffer(list)}>Let him choose</button>
    </div>
  );
}

/** Offer any two questions, whatever the plan says. Starts with the next two he hasn't answered. */
function OfferTwo({ questions, done, onOffer }: { questions: Question[]; done: string[]; onOffer: (c: Choice[]) => void }) {
  const [open, setOpen] = useState(false);
  const [ids, setIds] = useState<string[] | null>(null);
  const left = questions.filter((q) => !done.includes(q.id)).map((q) => q.id);
  const two = ids ?? [...left, ...questions.map((q) => q.id)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 2);
  if (questions.length < 2) return null;
  return (
    <section className={card} aria-label="Offer a choice of two">
      <button type="button" className="min-h-[44px] text-sm font-medium" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "− " : "+ "}Offer him any two questions</button>
      {open && (
        <div className="mt-1">
          {two.map((id, i) => (
            <select key={i} aria-label={i ? "Second question" : "First question"} className={input} value={id} onChange={(e) => setIds(two.map((x, j) => (j === i ? e.target.value : x)))}>
              {questions.map((q, n) => <option key={q.id} value={q.id}>Q{n + 1} {q.label ?? q.prompt.slice(0, 50)}{done.includes(q.id) ? " (done)" : ""}</option>)}
            </select>
          ))}
          <OfferRow questions={questions} start={two.map((q) => ({ q, v: "core" as Variant }))} onOffer={onOffer} />
        </div>
      )}
    </section>
  );
}

/** William reorders what ZiChen sees under the question header. Changes reach his screen within a few seconds. */
function ScreenOrder({ layout, visualOn, gameOn, save }: { layout: string[] | null; visualOn: boolean; gameOn: boolean; save: (layout: string[] | null) => Promise<unknown> }) {
  const order = orderOf(layout);
  const label = (k: string) => SECTIONS.find((x) => x.key === k)?.label ?? k;
  const empty = (k: string) => (k === "visual" && !visualOn) || (k === "game" && !gameOn);
  const move = (i: number, d: -1 | 1) => { const o = [...order]; [o[i], o[i + d]] = [o[i + d], o[i]]; void save(o); };
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const drop = (k: string) => {
    if (drag && drag !== k) {
      const o = order.filter((x) => x !== drag);
      // Dragging down lands below the row you drop on; dragging up lands above it.
      o.splice(o.indexOf(k) + (order.indexOf(drag) < order.indexOf(k) ? 1 : 0), 0, drag);
      void save(o);
    }
    setDrag(null); setOver(null);
  };
  const toTop = (k: string) => void save([k, ...order.filter((x) => x !== k)]);
  return (
    <section className={card} aria-label="His screen order">
      <p className="text-sm font-medium">His screen, top to bottom</p>
      <p className="mb-2 text-xs text-muted-foreground">Drag to reorder, or use the arrows. The question number, clock and pen label always stay at the top.</p>
      <ol className="space-y-1">
        {order.map((k, i) => (
          <li key={k} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", k); setDrag(k); }} onDragEnd={() => { setDrag(null); setOver(null); }}
            onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(k); } }} onDrop={(e) => { e.preventDefault(); drop(k); }}
            className={`flex cursor-grab items-center gap-1 rounded text-sm ${over === k && drag !== k ? "bg-primary/10 ring-1 ring-primary" : ""} ${drag === k ? "opacity-50" : ""}`}>
            <span aria-hidden className="text-muted-foreground">⠿</span><span className="w-5 text-right tabular-nums text-muted-foreground">{i + 1}.</span>
            <span className={`flex-1 ${empty(k) ? "text-muted-foreground" : ""}`}>{label(k)}{empty(k) && " (nothing showing)"}</span>
            <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === 0} aria-label={`Move ${label(k)} up`} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="h-9 w-9 rounded-md border border-border disabled:opacity-30" disabled={i === order.length - 1} aria-label={`Move ${label(k)} down`} onClick={() => move(i, 1)}>↓</button>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <button type="button" className={btnGhost} onClick={() => toTop("visual")}>Visual first</button>
        <button type="button" className={btnGhost} onClick={() => toTop("game")}>Game first</button>
        <button type="button" className={btnGhost} onClick={() => toTop("note")}>Note first</button>
        <button type="button" className={btnGhost} disabled={!layout} onClick={() => void save(null)}>Reset</button>
      </div>
    </section>
  );
}

/** His answers in the game on his screen, since this lesson started, read back every few seconds. */
function GameLive({ studentId, game, since, practice }: { studentId: string; game: string; since: string; practice: boolean }) {
  const [rows, setRows] = useState<{ topic_key: string; correct: boolean; ms: number }[]>([]);
  useEffect(() => {
    if (practice) return;
    let live = true;
    const load = () => supabase.from("game_answers").select("topic_key, correct, ms").eq("student_id", studentId).eq("game", game).gte("created_at", since)
      .then(({ data }) => { if (live) setRows((data as typeof rows | null) ?? []); });
    void load();
    const t = setInterval(load, 4000);
    return () => { live = false; clearInterval(t); };
  }, [studentId, game, since, practice]);
  if (practice) return <p className="mt-2 text-xs text-muted-foreground">In a practice run the game saves nothing, so his game answers only show here in a real lesson.</p>;
  if (!rows.length) return <p className="mt-2 text-xs text-muted-foreground">No game answers yet in this lesson. They appear here as he plays.</p>;
  const by = new Map<string, { n: number; ok: number }>();
  for (const r of rows) { const t = by.get(r.topic_key) ?? { n: 0, ok: 0 }; t.n++; if (r.correct) t.ok++; by.set(r.topic_key, t); }
  const ok = rows.filter((r) => r.correct).length;
  return (
    <div className="mt-2 text-sm" aria-live="polite">
      <p className="font-medium">In the game so far: {ok} right of {rows.length}</p>
      <ul className="text-xs text-muted-foreground">
        {[...by].map(([k, t]) => <li key={k}>{topicTitle(k)}: {t.ok}/{t.n}</li>)}
      </ul>
    </div>
  );
}


/** What the pupil's game sends during a live lesson (see public/games/engine.js, livePing). */
type GameState = {
  kind: "game"; slug: string; title: string; emoji: string; phase: "start" | "playing" | "wrong" | "done";
  goal: number; right: number; score: number; streak: number; clock: string; wrong?: number;
  topic?: string; q?: string; options?: string[] | null; svg?: string | null; typed?: string;
  last?: { q: string; given: string; ok: boolean; answer: string } | null;
};

/** His game, live: progress, the question on his screen, what he's typing, and how the last answer went. */
function GameMirror({ g, name }: { g: GameState; name: string }) {
  const pct = Math.min(100, Math.round((g.right / Math.max(1, g.goal)) * 100));
  return (
    <section className="rounded-lg border-2 border-violet-300 bg-violet-50/60 p-3" aria-label={`${name}'s game, live`}>
      <p className="text-xs font-medium uppercase tracking-wide text-violet-900">His game, live</p>
      <p className="mt-1 text-lg font-semibold"><span aria-hidden>{g.emoji}</span> {g.title}
        <span className="ml-2 text-sm font-normal text-muted-foreground">{g.phase === "start" ? "on the start screen" : g.phase === "done" ? "finished" : g.phase === "wrong" ? "reading how to do one he got wrong" : "playing"}</span></p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span>⏱ {g.clock}</span><span>⭐ {g.score}</span><span>🔥 {g.streak} in a row</span><span>✓ {g.right} of {g.goal}</span>{g.wrong ? <span>✗ {g.wrong} wrong</span> : null}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-100" role="progressbar" aria-valuenow={g.right} aria-valuemin={0} aria-valuemax={g.goal} aria-label="Right answers towards the finish">
        <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
      {g.phase !== "start" && g.phase !== "done" && g.q && (
        <div className="mt-3 rounded-md border border-border bg-card p-3">
          {g.topic && <p className="text-xs text-muted-foreground">{g.topic}</p>}
          {g.svg && <div className="my-2 flex justify-center [&_svg]:max-h-40 [&_svg]:w-auto" dangerouslySetInnerHTML={{ __html: g.svg }} />}
          <p className="font-medium">{g.q}</p>
          {g.options ? <p className="mt-1 text-sm text-muted-foreground">Choices: {g.options.join(" · ")}</p>
            : <p className="mt-1 text-sm">{name} is typing: <span className="font-mono">{g.typed?.trim() ? g.typed : "…"}</span></p>}
        </div>
      )}
      {g.last && (
        <p className={`mt-2 text-sm ${g.last.ok ? "text-emerald-800" : "text-red-800"}`}>
          Last answer: {g.last.ok ? "✓" : "✗"} "{g.last.given || "(blank)"}"{g.last.ok ? "" : `, answer ${g.last.answer}`} <span className="text-muted-foreground">({g.last.q})</span>
        </p>
      )}
      {g.phase === "done" && <p className="mt-2 text-sm font-medium">Round over: {g.score} points, {g.right} right. His answers are saved to his topics.</p>}
    </section>
  );
}


/** Your private notes from the lesson form, big and at the top, before and during the lesson. Never on his screen. */
/** A note you can type freely: what you type stays in the box (nothing from the server overwrites it while you're
 *  writing). A private note saves itself after a pause; a shared one only changes on his screen when you press Update. */
function NoteBox({ label: text, note, state, save }: { label: string; note: LiveNote | undefined; state: string; save: (body: string, shared: boolean) => void }) {
  const [draft, setDraft] = useState(note?.body ?? "");
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const shared = !!note?.shared;
  const saved = note?.body ?? "";
  // Take the saved text only when you're not typing and nothing is waiting to save.
  useEffect(() => { if (!focused && !timer.current) setDraft(saved); }, [saved, focused]);
  function type(v: string) {
    setDraft(v);
    clearTimeout(timer.current); timer.current = undefined;
    if (shared) return;                                   // shared: wait for Update
    timer.current = setTimeout(() => { timer.current = undefined; save(v, false); }, 900);
  }
  const changed = draft !== saved;
  return (
    <>
      <label className="mt-3 block text-sm">{text}
        <textarea rows={3} value={draft} onChange={(e) => type(e.target.value)} onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); if (!shared && changed) { clearTimeout(timer.current); timer.current = undefined; save(draft, false); } }}
          placeholder="What he said, what clicked, a tip for him…" className="mt-1 block w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:border-ring" />
      </label>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="flex gap-2">
          {!shared && <button type="button" className={btn} disabled={!draft.trim()} onClick={() => { clearTimeout(timer.current); timer.current = undefined; save(draft, true); }}>Share with him</button>}
          {shared && changed && <button type="button" className={btn} disabled={!draft.trim()} onClick={() => save(draft, true)}>Update on his screen</button>}
          {shared && <button type="button" className={btnGhost} onClick={() => { clearTimeout(timer.current); timer.current = undefined; save(draft, false); }}>Unshare</button>}
        </span>
        <span className="text-xs text-muted-foreground" aria-live="polite">{state === "saving" ? "Saving…" : state === "error" ? "Didn't save" : shared ? (changed ? "Not sent yet: press Update" : "✓ On his screen") : draft ? (changed ? "Typing…" : "Saved, only you see it") : ""}</span>
      </div>
    </>
  );
}

function DraftCheck({ lessonId, onDraft }: { lessonId: string | null; onDraft: (d: boolean) => void }) {
  useEffect(() => {
    if (!lessonId) { onDraft(false); return; }
    supabase.from("lessons").select("status").eq("id", lessonId).maybeSingle().then(({ data }) => onDraft(data?.status === "draft"));
  }, [lessonId]);
  return null;
}

function PlanNotes({ lessonId, folded = false }: { lessonId: string | null; folded?: boolean }) {
  const [notes, setNotes] = useState<string | null>(null);
  const [open, setOpen] = useState(!folded);
  useEffect(() => {
    if (!lessonId) { setNotes(null); return; }
    supabase.from("lesson_notes").select("notes").eq("lesson_id", lessonId).maybeSingle()
      .then(({ data }) => setNotes(((data?.notes as string | undefined) ?? "").trim() || null));
  }, [lessonId]);
  if (!notes) return null;
  return (
    <section className="mb-4 rounded-lg border-2 border-amber-300 bg-amber-50 p-4 text-amber-950" aria-label="Your notes for this lesson">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Your notes for this lesson <span className="font-normal text-amber-800">(only you see these)</span></h2>
        <button type="button" className="min-h-[40px] rounded-md border border-amber-300 bg-white/60 px-3 text-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</button>
      </div>
      {open && <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed">{notes}</p>}
    </section>
  );
}
