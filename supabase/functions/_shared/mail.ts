// Shared helpers for the tutoring Edge Functions: service client, secrets, calendar invites, email.
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

export function admin(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Secrets live in private.app_secrets (not exposed through the API), read with the service role. */
export async function secret(db: SupabaseClient, key: string): Promise<string | null> {
  const { data } = await db.rpc("app_secret", { p_key: key });
  return (data as string | null) ?? null;
}

export async function setting(db: SupabaseClient, key: string, fallback: string): Promise<string> {
  const { data } = await db.from("settings").select("value").eq("key", key).maybeSingle();
  return data?.value ?? fallback;
}

/** The signed-in caller, if they're the tutor. */
export async function tutorFrom(req: Request, db: SupabaseClient) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  if (!jwt) return null;
  const { data: { user } } = await db.auth.getUser(jwt);
  if (!user) return null;
  const { data: p } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return p?.role === "tutor" ? user : null;
}

export type Lesson = {
  id: string; title: string; focus: string | null; plan: string | null; homework: string | null;
  starts_at: string; ends_at: string; meet_url: string | null; location: string | null; status: string;
};

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

/** A calendar invite (.ics) that Google, Apple and Outlook calendars all accept. */
export function ics(lesson: Lesson, organiser: string, attendee: string, method: "REQUEST" | "CANCEL"): string {
  const where = lesson.meet_url ?? lesson.location ?? "";
  const desc = [lesson.focus, lesson.meet_url && `Join: ${lesson.meet_url}`].filter(Boolean).join("\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//William Parsons Tutoring//EN", `METHOD:${method}`, "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${lesson.id}@tutoring.williamparsons.me`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(lesson.starts_at)}`,
    `DTEND:${stamp(lesson.ends_at)}`,
    `SUMMARY:${esc(lesson.title)}`,
    desc ? `DESCRIPTION:${esc(desc)}` : "",
    where ? `LOCATION:${esc(where)}` : "",
    `ORGANIZER;CN=William Parsons:mailto:${organiser}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:${attendee}`,
    `STATUS:${method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
    `SEQUENCE:${Math.floor(Date.now() / 1000)}`,
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:Tutoring in 30 minutes", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}

/** "Add to Google Calendar" link for the same lesson. */
export function googleLink(lesson: Lesson): string {
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", lesson.title);
  u.searchParams.set("dates", `${stamp(lesson.starts_at)}/${stamp(lesson.ends_at)}`);
  u.searchParams.set("details", [lesson.focus, lesson.meet_url && `Join: ${lesson.meet_url}`].filter(Boolean).join("\n"));
  if (lesson.meet_url || lesson.location) u.searchParams.set("location", lesson.meet_url ?? lesson.location ?? "");
  u.searchParams.set("ctz", "Europe/London");
  return u.toString();
}

export const londonTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

const h = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The email body: Arial, one colour, plain and short. */
export function lessonEmail(opts: { kind: "scheduled" | "updated" | "cancelled" | "reminder"; student: string; parent: string | null; lesson: Lesson; site: string }) {
  const { kind, student, parent, lesson, site } = opts;
  const when = londonTime(lesson.starts_at);
  const end = new Date(lesson.ends_at).toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "numeric", minute: "2-digit" });
  const opener = {
    scheduled: `${student}'s next lesson is booked for ${when} until ${end} (UK time).`,
    updated: `${student}'s lesson has moved. It's now ${when} until ${end} (UK time).`,
    cancelled: `${student}'s lesson on ${when} is cancelled.`,
    reminder: `A quick reminder of ${student}'s lesson on ${when} until ${end} (UK time).`,
  }[kind];
  const subject = {
    scheduled: `Lesson booked: ${lesson.title}, ${when}`,
    updated: `Lesson moved: ${lesson.title}, now ${when}`,
    cancelled: `Lesson cancelled: ${lesson.title}, ${when}`,
    reminder: `Reminder: ${lesson.title}, ${when}`,
  }[kind];
  const lines = [
    `<p>Dear ${h(parent ?? "Sir or Madam")},</p>`,
    `<p>${h(opener)}</p>`,
    kind !== "cancelled" && lesson.focus ? `<p>We'll be working on ${h(lesson.focus)}.</p>` : "",
    kind !== "cancelled" && lesson.meet_url ? `<p>Join here: <a href="${h(lesson.meet_url)}">${h(lesson.meet_url)}</a></p>` : "",
    kind !== "cancelled" && lesson.location ? `<p>Where: ${h(lesson.location)}</p>` : "",
    kind !== "cancelled" ? `<p><a href="${h(googleLink(lesson))}">Add it to Google Calendar</a>, or open the attached invite for any other calendar.</p>` : "",
    kind !== "cancelled" ? `<p>The plan, homework and progress are all at <a href="${h(site)}/portal">${h(site.replace(/^https?:\/\//, ""))}/portal</a>.</p>` : "",
    `<p>Many thanks,<br>William</p>`,
  ].filter(Boolean).join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1f2937">${lines}</div>`;
  const text = lines.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
  return { subject, html, text };
}

/** "Notes are ready" email to the parent: short, by nickname, with a link to the lesson page. */
export function notesEmail(opts: { student: string; parent: string | null; title: string; date: string; link: string; homework?: boolean }) {
  const { student, parent, title, date, link, homework } = opts;
  const subject = `${student}'s lesson notes are ready: ${title}`;
  const lines = [
    `<p>Dear ${h(parent ?? "Sir or Madam")},</p>`,
    `<p>I hope you're well! ${h(student)}'s notes from his lesson on ${h(date)} are ready. ${h(student)} can see them${homework ? ", and some simple, fun games and questions to try for homework," : ""} here:</p>`,
    `<p><a href="${h(link)}">${h(link)}</a></p>`,
    `<p>Many thanks,<br>William</p>`,
  ].join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1f2937">${lines}</div>`;
  const text = lines.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'");
  return { subject, html, text };
}

export async function sendMail(db: SupabaseClient, msg: { to: string[]; subject: string; html: string; text: string; ics?: string; replyTo?: string }) {
  const key = await secret(db, "resend_api_key");
  if (!key) throw new Error("Resend key missing");
  const from = await setting(db, "from_email", "William Parsons Tutoring <tutoring@williamparsons.me>");
  const body: Record<string, unknown> = {
    from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text,
    reply_to: msg.replyTo ?? (await setting(db, "tutor_email", "studio@williamparsons.me")),
  };
  if (msg.ics) body.attachments = [{ filename: "lesson.ics", content: btoa(unescape(encodeURIComponent(msg.ics))), content_type: `text/calendar; method=${msg.ics.includes("METHOD:CANCEL") ? "CANCEL" : "REQUEST"}` }];
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return await r.json();
}
