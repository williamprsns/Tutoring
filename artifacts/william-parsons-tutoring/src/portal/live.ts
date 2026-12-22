// Shared pieces of a live lesson: which version of a question is on screen, its answer-key name,
// and a hook that keeps a session, its answers, history, marks, notes and the pupil's presence in step on both screens.
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { Choice, LiveAnswer, LiveMark, LiveNote, LivePresence, LiveResponse, LiveSession, QVersion, Question, Variant } from "./types";

export const VARIANT_LABEL: Record<Variant, string> = { steps: "Steps", core: "Core", challenge: "Challenge" };

/** The version of a question to show. Falls back to the core question if that version doesn't exist. */
export function versionOf(q: Question, v: Variant): QVersion {
  if (v !== "core" && q[v]) return q[v]!;
  return { prompt: q.prompt, type: q.type, widget: q.widget, options: q.options, hints: q.hints, pic: q.pic, pen: q.pen };
}
export const keyOf = (qid: string, v: Variant) => (v === "core" ? qid : `${qid}.${v}`);

/** "47s" or "2:05" */
export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
/** "21:04:37" in the viewer's time zone. */
export const stamp = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Ticks once a second so timers redraw. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

const byKey = <T extends { question_key: string }>(rows: T[] | null) => Object.fromEntries((rows ?? []).map((x) => [x.question_key, x]));

/**
 * Keeps one live session in step: realtime changes arrive at once, and a light poll every 3 seconds
 * covers a dropped connection. The pupil can only read what RLS lets him (his session, answers, shared notes).
 */
export function useLive(sessionId: string | null, opts: { tutor?: boolean } = {}) {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [responses, setResponses] = useState<Record<string, LiveResponse>>({});
  const [notes, setNotes] = useState<Record<string, LiveNote>>({});
  const [log, setLog] = useState<LiveAnswer[]>([]);
  const [marks, setMarks] = useState<Record<string, LiveMark>>({});
  const [presence, setPresence] = useState<LivePresence | null>(null);
  const idRef = useRef(sessionId);
  idRef.current = sessionId;
  const tutor = !!opts.tutor;

  useEffect(() => {
    if (!sessionId) { setSession(null); setResponses({}); setNotes({}); setLog([]); setMarks({}); setPresence(null); return; }
    let alive = true;
    const load = async () => {
      const [s, r, n, l, m, p] = await Promise.all([
        supabase.from("live_sessions").select("*").eq("id", sessionId).maybeSingle(),
        supabase.from("live_responses").select("*").eq("session_id", sessionId),
        supabase.from("live_notes").select("*").eq("session_id", sessionId),
        supabase.from("live_answer_log").select("*").eq("session_id", sessionId).order("at"),
        tutor ? supabase.from("live_marks").select("*").eq("session_id", sessionId) : Promise.resolve({ data: null }),
        tutor ? supabase.from("live_presence").select("*").eq("session_id", sessionId).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      if (!alive || idRef.current !== sessionId) return;
      if (s.data) setSession((cur) => (cur && cur.updated_at > (s.data as LiveSession).updated_at ? cur : (s.data as LiveSession)));
      setResponses(byKey(r.data as LiveResponse[] | null));
      setNotes((cur) => {
        const fresh = byKey(n.data as LiveNote[] | null);
        // Keep a note the tutor is typing right now if the poll returns an older copy.
        for (const [k, v] of Object.entries(cur)) if (!fresh[k] || v.updated_at > fresh[k].updated_at) fresh[k] = v;
        return fresh;
      });
      setLog((l.data as LiveAnswer[] | null) ?? []);
      if (tutor) {
        setMarks((cur) => {
          const fresh = Object.fromEntries(((m.data as LiveMark[] | null) ?? []).map((x) => [x.question_id, x]));
          for (const [k, v] of Object.entries(cur)) if (!fresh[k] || v.updated_at > fresh[k].updated_at) fresh[k] = v;
          return fresh;
        });
        setPresence((p.data as LivePresence | null) ?? null);
      }
    };
    void load();
    const poll = setInterval(() => { if (!document.hidden) void load(); }, 3000);
    let ch = supabase
      .channel(`live-${sessionId}-${tutor ? "t" : "p"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "live_sessions", filter: `id=eq.${sessionId}` }, (e) => {
        if (e.new && "id" in e.new) setSession(e.new as LiveSession);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "live_responses", filter: `session_id=eq.${sessionId}` }, (e) => {
        const r = e.new as LiveResponse; if (r?.question_key) setResponses((m) => ({ ...m, [r.question_key]: r }));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "live_notes", filter: `session_id=eq.${sessionId}` }, (e) => {
        const r = e.new as LiveNote; if (r?.question_key) setNotes((m) => ({ ...m, [r.question_key]: r }));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "live_answer_log", filter: `session_id=eq.${sessionId}` }, (e) => {
        const r = e.new as LiveAnswer; if (r?.id) setLog((l) => (l.some((x) => x.id === r.id) ? l : [...l, r]));
      });
    if (tutor) {
      ch = ch.on("postgres_changes", { event: "*", schema: "public", table: "live_presence", filter: `session_id=eq.${sessionId}` }, (e) => {
        if (e.new && "session_id" in e.new) setPresence(e.new as LivePresence);
      });
    }
    ch.subscribe();
    return () => { alive = false; clearInterval(poll); void supabase.removeChannel(ch); };
  }, [sessionId, tutor]);

  return { session, setSession, responses, setResponses, notes, setNotes, log, setLog, marks, setMarks, presence };
}

/** Same marking as live_answer() on the server; used only in practice runs from the tutor's preview tab. */
export function markLocal(type: QVersion["type"], given: string, correct: string | undefined): boolean | null {
  const g = given.trim();
  if (!correct || !g) return null;
  if (type === "number") {
    const a = Number(g.replace(/,/g, "")), b = Number(correct.replace(/,/g, ""));
    return !Number.isNaN(a) && Math.abs(a - b) < 0.0001;
  }
  const n = (t: string) => t.trim().replace(/\s+/g, " ").toLowerCase();
  return n(g) === n(correct);
}

// ---- Presence: what the pupil's screen is doing right now --------------------------------------------------------
// The live screen fills these in; the beacon in PortalApp sends them with the page every few seconds.
export const beacon: { key: string | null; tool: Record<string, unknown> | null; bump: () => void; /** The lesson at the top of his dashboard: in view, scrolled past, or not there. */ stage: "in" | "past" | null } = { key: null, tool: null, bump: () => {}, stage: null };

/** Plain-English name for a pupil page, from its path inside /portal. */
export function pageName(path: string) {
  const p = path.replace(/^\/tutor\/[^/]+\/as/, "") || "/";
  if (p === "/" || p === "") return beacon.stage === "in" ? "live lesson" : beacon.stage === "past" ? "his dashboard, below the lesson" : "dashboard";
  if (p.startsWith("/live")) return "live lesson";
  if (p.startsWith("/task")) return "a task";
  return p.replace(/^\//, "");
}

/** What William's "Next" button does: the round's game, two questions to pick from, or the next question. */
export type NextStep = { kind: "game"; slug: string } | { kind: "choice"; choices: Choice[] } | { kind: "question"; q: Question } | null;
export function nextStep(qs: Question[], s: Pick<LiveSession, "question_id" | "stage" | "choices"> & { created_at?: string; question_started_at?: string }): NextStep {
  const at = (i: number): NextStep => {
    const q = qs[i];
    if (!q) return null;
    const mate = qs[i + 1];
    return q.pair && mate?.pair === q.pair ? { kind: "choice", choices: [{ q: q.id, v: "core" }, { q: mate.id, v: "core" }] } : { kind: "question", q };
  };
  // While he's choosing, "next" is what follows the two on offer.
  const here = s.stage === "choice" && s.choices?.length ? s.choices[s.choices.length - 1].q : s.question_id;
  const i = Math.max(0, qs.findIndex((q) => q.id === here));
  const cur = qs[i];
  if (!cur) return null;
  // Nothing has been up yet (the lesson has only just started), so begin at the beginning.
  if (s.stage === "ready" && s.question_started_at === s.created_at) return at(i);
  if ((s.stage === "question" || s.stage === "choice") && cur.then_game) return { kind: "game", slug: cur.then_game };
  let j = i + 1;
  while (cur.pair && qs[j]?.pair === cur.pair) j++; // the one he didn't pick
  return at(j);
}

/** The parts of his live screen William can reorder, in their default order. */
export const SECTIONS = [
  { key: "question", label: "Question and picture" },
  { key: "hints", label: "Hints" },
  { key: "answer", label: "Answer box" },
  { key: "visual", label: "Visual" },
  { key: "game", label: "Game" },
  { key: "note", label: "Your note to him" },
] as const;
export const DEFAULT_ORDER: string[] = SECTIONS.map((x) => x.key);
/** A saved order, cleaned up: unknown keys dropped, any missing ones added at the end. */
export function orderOf(layout: string[] | null | undefined): string[] {
  const known = (layout ?? []).filter((k, i, a) => DEFAULT_ORDER.includes(k) && a.indexOf(k) === i);
  return [...known, ...DEFAULT_ORDER.filter((k) => !known.includes(k))];
}

/** A lesson's general notes (session_notes): William writes them; "shared" puts them at the top of the pupil's lesson page.
 *  Saves a moment after each change. */
export function useSessionNotes(sessionId: string | null) {
  const [body, setBody] = useState("");
  const [shared, setShared] = useState(false);
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ body: "", shared: false });
  useEffect(() => {
    if (!sessionId) return;
    supabase.from("session_notes").select("body, shared").eq("session_id", sessionId).maybeSingle().then(({ data }) => {
      const d = (data as { body: string; shared: boolean } | null) ?? { body: "", shared: false };
      latest.current = d; setBody(d.body); setShared(d.shared);
    });
  }, [sessionId]);
  function save(patch: Partial<{ body: string; shared: boolean }>, wait = 500) {
    if (!sessionId) return;
    latest.current = { ...latest.current, ...patch };
    if (patch.body != null) setBody(patch.body);
    if (patch.shared != null) setShared(patch.shared);
    clearTimeout(timer.current);
    setState("saving");
    timer.current = setTimeout(async () => {
      const { error } = await supabase.from("session_notes").upsert({ session_id: sessionId, ...latest.current, updated_at: new Date().toISOString() });
      setState(error ? "error" : "saved");
    }, wait);
  }
  return { body, shared, state, setBody: (b: string) => save({ body: b }), setShared: (s: boolean) => save({ shared: s }, 0) };
}
