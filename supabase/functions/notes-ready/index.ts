// Emails the parent that a lesson's notes are ready, with a link to the pupil's lesson page. Tutor only.
// { session_id, preview: true } returns the email without sending, so the tutor sees it first.
import { admin, cors, json, notesEmail, sendMail, setting, tutorFrom } from "../_shared/mail.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const db = admin();
  const tutor = await tutorFrom(req, db);
  if (!tutor) return json({ error: "Only the tutor can send this email." }, 403);

  const { session_id, preview } = await req.json().catch(() => ({}));
  if (!session_id) return json({ error: "session_id is required" }, 400);
  const { data: s } = await db.from("live_sessions").select("id, student_id, practice, created_at, lesson_id, assignment_id").eq("id", session_id).maybeSingle();
  if (!s) return json({ error: "Lesson not found" }, 404);
  if (s.practice) return json({ error: "That was a practice run, so there's nothing for the parent to see." }, 400);
  const [{ data: st }, { data: lesson }, { data: work }] = await Promise.all([
    db.from("students").select("parent_email, parent_name, parent_nickname, profiles(display_name)").eq("id", s.student_id).maybeSingle(),
    s.lesson_id ? db.from("lessons").select("title").eq("id", s.lesson_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("assignments").select("title").eq("id", s.assignment_id).maybeSingle(),
  ]);
  const { count: hw } = s.lesson_id ? await db.from("homework_items").select("id", { count: "exact", head: true }).eq("lesson_id", s.lesson_id) : { count: 0 };
  const to = (st?.parent_email as string | null) ?? null;
  if (!to) return json({ error: "There's no parent email on his profile." }, 400);
  const site = await setting(db, "site_url", "https://tutor.williamparsons.me");
  const student = ((st?.profiles as { display_name: string } | null)?.display_name ?? "Your child").split(" ")[0];
  const date = new Date(s.created_at).toLocaleDateString("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long" });
  const mail = notesEmail({ student, parent: (st?.parent_nickname as string | null) ?? (st?.parent_name as string | null) ?? null,
    title: (lesson?.title as string | undefined) ?? (work?.title as string | undefined) ?? "his lesson", date, link: `${site}/portal/lesson/${s.id}`, homework: (hw ?? 0) > 0 });
  if (preview) return json({ to, ...mail });
  try {
    await sendMail(db, { to: [to], ...mail });
  } catch (e) {
    return json({ error: `Email not sent: ${(e as Error).message}` }, 502);
  }
  const at = new Date().toISOString();
  await db.from("live_sessions").update({ notes_emailed_at: at }).eq("id", s.id);
  return json({ sent: true, to, at });
});
