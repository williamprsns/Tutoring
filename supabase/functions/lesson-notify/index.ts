// Emails the parent (or the test address) when the tutor books, moves or cancels a lesson:
// a short note, an "Add to Google Calendar" link and a calendar invite. Tutor only.
import { admin, cors, ics, json, lessonEmail, sendMail, setting, tutorFrom, type Lesson } from "../_shared/mail.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const db = admin();
  const tutor = await tutorFrom(req, db);
  if (!tutor) return json({ error: "Only the tutor can send lesson emails." }, 403);

  const { lesson_id, kind } = await req.json().catch(() => ({}));
  if (!lesson_id || !["scheduled", "updated", "cancelled"].includes(kind)) return json({ error: "lesson_id and kind are required" }, 400);

  const { data: lesson } = await db.from("lessons").select("*, students(notify_email, parent_name, profiles(display_name))").eq("id", lesson_id).maybeSingle();
  if (!lesson) return json({ error: "Lesson not found" }, 404);
  const st = lesson.students as { notify_email: string; parent_name: string | null; profiles: { display_name: string } };
  const site = await setting(db, "site_url", "https://tutoring.williamparsons.me");
  const organiser = await setting(db, "tutor_email", "studio@williamparsons.me");
  const mail = lessonEmail({ kind, student: st.profiles.display_name, parent: st.parent_name, lesson: lesson as Lesson, site });
  try {
    await sendMail(db, { to: [st.notify_email], ...mail, ics: ics(lesson as Lesson, organiser, st.notify_email, kind === "cancelled" ? "CANCEL" : "REQUEST") });
  } catch (e) {
    return json({ error: `Email not sent: ${(e as Error).message}` }, 502);
  }
  await db.from("lessons").update({ notified_at: new Date().toISOString(), reminded_at: kind === "updated" ? null : lesson.reminded_at }).eq("id", lesson_id);
  return json({ sent: true, to: st.notify_email });
});
