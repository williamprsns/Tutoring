// Run hourly by pg_cron: emails a reminder for each lesson starting in the next 24 hours that
// hasn't had one. Called with the cron token from private.app_secrets, not a user session.
import { admin, cors, ics, json, lessonEmail, secret, sendMail, setting, type Lesson } from "../_shared/mail.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();
  const token = await secret(db, "cron_token");
  if (!token || req.headers.get("x-cron-token") !== token) return json({ error: "Forbidden" }, 403);

  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600 * 1000);
  const { data: due } = await db.from("lessons")
    .select("*, students(notify_email, parent_name, profiles(display_name))")
    .eq("status", "scheduled").is("reminded_at", null)
    .gt("starts_at", now.toISOString()).lte("starts_at", soon.toISOString());
  const site = await setting(db, "site_url", "https://tutoring.williamparsons.me");
  const organiser = await setting(db, "tutor_email", "studio@williamparsons.me");
  let sent = 0;
  const failed: string[] = [];
  for (const lesson of due ?? []) {
    const st = lesson.students as { notify_email: string; parent_name: string | null; profiles: { display_name: string } };
    try {
      const mail = lessonEmail({ kind: "reminder", student: st.profiles.display_name, parent: st.parent_name, lesson: lesson as Lesson, site });
      await sendMail(db, { to: [st.notify_email], ...mail, ics: ics(lesson as Lesson, organiser, st.notify_email, "REQUEST") });
      await db.from("lessons").update({ reminded_at: new Date().toISOString() }).eq("id", lesson.id);
      sent++;
    } catch (e) {
      failed.push(`${lesson.id}: ${(e as Error).message}`);
    }
  }
  return json({ checked: due?.length ?? 0, sent, failed });
});
