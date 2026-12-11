// Shared pieces of a live lesson: which version of a question is on screen, its answer-key name,
// and a hook that keeps a session, its answers and its notes in step on both screens.
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { LiveNote, LiveResponse, LiveSession, QVersion, Question, Variant } from "./types";

export const VARIANT_LABEL: Record<Variant, string> = { steps: "Steps", core: "Core", challenge: "Challenge" };

/** The version of a question to show. Falls back to the core question if that version doesn't exist. */
export function versionOf(q: Question, v: Variant): QVersion {
  if (v !== "core" && q[v]) return q[v]!;
  return { prompt: q.prompt, type: q.type, options: q.options, hints: q.hints, pic: q.pic };
}
export const keyOf = (qid: string, v: Variant) => (v === "core" ? qid : `${qid}.${v}`);

/** "47s" or "2:05" */
export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Ticks once a second so timers redraw. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

/**
 * Keeps one live session in step: realtime changes arrive at once, and a light poll every 3 seconds
 * covers a dropped connection. `notesShared` limits notes to shared ones (the pupil can only read those anyway).
 */
export function useLive(sessionId: string | null) {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [responses, setResponses] = useState<Record<string, LiveResponse>>({});
  const [notes, setNotes] = useState<Record<string, LiveNote>>({});
  const idRef = useRef(sessionId);
  idRef.current = sessionId;

  useEffect(() => {
    if (!sessionId) { setSession(null); setResponses({}); setNotes({}); return; }
    let alive = true;
    const load = async () => {
      const [s, r, n] = await Promise.all([
        supabase.from("live_sessions").select("*").eq("id", sessionId).maybeSingle(),
        supabase.from("live_responses").select("*").eq("session_id", sessionId),
        supabase.from("live_notes").select("*").eq("session_id", sessionId),
      ]);
      if (!alive || idRef.current !== sessionId) return;
      if (s.data) setSession(s.data as LiveSession);
      setResponses(Object.fromEntries(((r.data as LiveResponse[] | null) ?? []).map((x) => [x.question_key, x])));
      setNotes((cur) => {
        const fresh = Object.fromEntries(((n.data as LiveNote[] | null) ?? []).map((x) => [x.question_key, x]));
        // Keep a note the tutor is typing right now if the poll returns an older copy.
        for (const [k, v] of Object.entries(cur)) if (fresh[k] && v.updated_at > fresh[k].updated_at) fresh[k] = v;
        return fresh;
      });
    };
    void load();
    const poll = setInterval(() => { if (!document.hidden) void load(); }, 3000);
    const ch = supabase
      .channel(`live-${sessionId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "live_sessions", filter: `id=eq.${sessionId}` }, (p) => {
        if (p.new && "id" in p.new) setSession(p.new as LiveSession);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "live_responses", filter: `session_id=eq.${sessionId}` }, (p) => {
        const r = p.new as LiveResponse; if (r?.question_key) setResponses((m) => ({ ...m, [r.question_key]: r }));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "live_notes", filter: `session_id=eq.${sessionId}` }, (p) => {
        const r = p.new as LiveNote; if (r?.question_key) setNotes((m) => ({ ...m, [r.question_key]: r }));
      })
      .subscribe();
    return () => { alive = false; clearInterval(poll); void supabase.removeChannel(ch); };
  }, [sessionId]);

  return { session, setSession, responses, setResponses, notes, setNotes };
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
