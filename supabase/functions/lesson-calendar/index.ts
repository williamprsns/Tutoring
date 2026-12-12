// Google Calendar events for lessons, in studio@williamparsons.me's calendar.
//
// POST (tutor only), JSON { action, lesson_id? }:
//   status   -> { connected }                      is the calendar connected?
//   connect  -> { url }                            Google sign-in link; William presses Allow once
//   create   -> { calendar_url, meet_url }         create (or update) the lesson's event; online = new Meet link
//   invite   -> { invited: email }                 add the parent to the event; Google emails them the invite
// GET ?code&state: Google sends William back here after Allow; we keep the refresh token in private.app_secrets.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { admin, cors, json, secret } from "../_shared/mail.ts";

/** Is the caller the tutor? The database checks their session itself (row-level security), so a forged or pupil token gets nothing. */
async function isTutor(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return false;
  const key = Deno.env.get("SUPABASE_ANON_KEY")!;
  const user = createClient(Deno.env.get("SUPABASE_URL")!, key, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  // visuals is tutor-only (RLS: private.is_tutor()); a pupil or a bad token reads nothing.
  const { data, error } = await user.from("visuals").select("id").limit(1);
  return !error && (data?.length ?? 0) > 0;
}

const SELF = "https://vhnbnayygcvmwdxijgik.supabase.co/functions/v1/lesson-calendar";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const TZ = "Europe/London";
type DB = ReturnType<typeof admin>;

const page = (title: string, body: string) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
  <body style="font-family:Arial,sans-serif;max-width:480px;margin:48px auto;padding:0 16px;color:#1f2937"><h1 style="font-size:22px">${title}</h1><p>${body}</p></body>`,
  { headers: { "Content-Type": "text/html; charset=utf-8" } },
);

async function accessToken(db: DB): Promise<string> {
  const [id, sec, refresh] = await Promise.all([secret(db, "google_client_id"), secret(db, "google_client_secret"), secret(db, "google_refresh_token")]);
  if (!id || !sec) throw new Error("Google keys are missing.");
  if (!refresh) throw new Error("NOT_CONNECTED");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: sec, refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error === "invalid_grant" ? "NOT_CONNECTED" : `Google sign-in failed: ${j.error_description ?? j.error}`);
  return j.access_token as string;
}

async function google(token: string, url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = r.status === 204 ? {} : await r.json();
  if (!r.ok) throw new Error(`Google Calendar: ${j.error?.message ?? r.status}`);
  return j;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();

  // Google's redirect after William presses Allow.
  if (req.method === "GET") {
    const u = new URL(req.url);
    const code = u.searchParams.get("code"), state = u.searchParams.get("state");
    if (u.searchParams.get("error")) return page("Not connected", "Google didn't give access. Close this tab and try Connect again.");
    const expected = await secret(db, "google_oauth_state");
    if (!code || !state || !expected || state !== expected) return page("Link expired", "Close this tab and press Connect again in the lesson form.");
    const [id, sec] = await Promise.all([secret(db, "google_client_id"), secret(db, "google_client_secret")]);
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: id!, client_secret: sec!, redirect_uri: SELF, grant_type: "authorization_code" }),
    });
    const j = await r.json();
    if (!r.ok || !j.refresh_token) return page("Not connected", `Google didn't return a key (${j.error ?? "no refresh token"}). Try Connect again.`);
    await db.rpc("set_app_secret", { p_key: "google_refresh_token", p_value: j.refresh_token });
    await db.rpc("set_app_secret", { p_key: "google_oauth_state", p_value: crypto.randomUUID() }); // one use only
    return page("Calendar connected ✓", "studio@williamparsons.me's calendar is connected. Close this tab and press Create calendar event in the lesson form.");
  }

  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!(await isTutor(req))) return json({ error: "Only the tutor can do this." }, 403);
  const { action, lesson_id, also } = await req.json().catch(() => ({}));

  if (action === "status") {
    try { await accessToken(db); return json({ connected: true }); } catch { return json({ connected: false }); }
  }
  if (action === "connect") {
    const state = crypto.randomUUID();
    await db.rpc("set_app_secret", { p_key: "google_oauth_state", p_value: state });
    const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
      client_id: (await secret(db, "google_client_id"))!, redirect_uri: SELF, response_type: "code", scope: SCOPE,
      access_type: "offline", prompt: "consent", login_hint: "studio@williamparsons.me", state,
    });
    return json({ url });
  }

  const { data: lesson } = await db.from("lessons").select("*, students(parent_email, parent_name, profiles(display_name))").eq("id", lesson_id ?? "").maybeSingle();
  if (!lesson) return json({ error: "Lesson not found. Save it first." }, 404);
  let token: string;
  try { token = await accessToken(db); } catch (e) {
    return json({ error: (e as Error).message === "NOT_CONNECTED" ? "Connect the calendar first." : (e as Error).message, not_connected: (e as Error).message === "NOT_CONNECTED" }, 400);
  }

  try {
    if (action === "create") {
      const missing = [!lesson.title?.trim() && "title", !lesson.focus?.trim() && "aim", !lesson.homework?.trim() && "between lessons", lesson.mode === "in_person" && !lesson.location?.trim() && "place"].filter(Boolean);
      if (missing.length) return json({ error: `Fill in the ${missing.join(", ")} first.` }, 400);
      const online = lesson.mode !== "in_person";
      const event: Record<string, unknown> = {
        summary: lesson.title,
        description: `Aim: ${lesson.focus}\n\nBetween lessons: ${lesson.homework}`,
        start: { dateTime: lesson.starts_at, timeZone: TZ },
        end: { dateTime: lesson.ends_at, timeZone: TZ },
        location: online ? "" : lesson.location,
        reminders: { useDefault: true },
      };
      // A new Meet link only when going online and there isn't one on the event yet.
      let existing: Record<string, unknown> | null = null;
      if (lesson.calendar_event_id) existing = await google(token, `${CAL}/${lesson.calendar_event_id}`, "GET").catch(() => null);
      const hasMeet = !!(existing as { hangoutLink?: string } | null)?.hangoutLink;
      // If the lesson already names a different Meet room (e.g. one the family were invited to elsewhere), point the event at it.
      const want = online ? /meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/.exec(lesson.meet_url ?? "")?.[1] : undefined;
      const have = /meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/.exec((existing as { hangoutLink?: string } | null)?.hangoutLink ?? "")?.[1];
      if (want && want !== have) event.conferenceData = { conferenceId: want, conferenceSolution: { key: { type: "hangoutsMeet" } }, entryPoints: [{ entryPointType: "video", uri: `https://meet.google.com/${want}`, label: `meet.google.com/${want}` }] };
      else if (online && !hasMeet) event.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } };
      if (!online && hasMeet) event.conferenceData = null;
      const saved = existing && (existing as { status?: string }).status !== "cancelled"
        ? await google(token, `${CAL}/${lesson.calendar_event_id}?conferenceDataVersion=1&sendUpdates=all`, "PATCH", event)
        : await google(token, `${CAL}?conferenceDataVersion=1`, "POST", event);
      const meet = online ? (saved.hangoutLink as string | undefined) ?? null : null;
      await db.from("lessons").update({ calendar_event_id: saved.id, calendar_url: saved.htmlLink, meet_url: online ? meet : null }).eq("id", lesson.id);
      return json({ calendar_url: saved.htmlLink, meet_url: meet, updated: !!existing });
    }

    if (action === "invite") {
      const st = lesson.students as { parent_email: string | null };
      if (!st?.parent_email) return json({ error: "Add the parent's email in his Profile first." }, 400);
      if (!lesson.calendar_event_id) return json({ error: "Create the calendar event first." }, 400);
      const ev = await google(token, `${CAL}/${lesson.calendar_event_id}`, "GET");
      const attendees = ((ev.attendees as { email: string }[] | undefined) ?? []).filter((a) => a.email.toLowerCase() !== st.parent_email!.toLowerCase());
      attendees.push({ email: st.parent_email });
      // Optional extra guests (e.g. William's own other calendar), never duplicated.
      for (const e of (Array.isArray(also) ? also : []).filter((x: unknown): x is string => typeof x === "string" && /^[^@\s]+@[^@\s]+$/.test(x)))
        if (!attendees.some((a) => a.email.toLowerCase() === e.toLowerCase())) attendees.push({ email: e });
      await google(token, `${CAL}/${lesson.calendar_event_id}?sendUpdates=all`, "PATCH", { attendees });
      const at = new Date().toISOString();
      await db.from("lessons").update({ invited_at: at, invited_email: st.parent_email }).eq("id", lesson.id);
      return json({ invited: st.parent_email, at });
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
  return json({ error: "Unknown action" }, 400);
});
