// Tutor-only account management. Pupils sign in with a username; behind the scenes that's
// <username>@students.tutor.williamparsons.me, so nobody needs a real email address.
//   { action: "create_student", username, password, display_name, year_group?, school?, goal?, interests?, parent_name?, parent_email? }
//   { action: "set_password", user_id, password }
//   { action: "tutor_code" }  -> creates the tutor the first time; emails the tutor a one-time code to set a password
import { admin, cors, json, sendMail, setting, tutorFrom } from "../_shared/mail.ts";

const STUDENT_DOMAIN = "students.tutor.williamparsons.me";
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,30}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const db = admin();
  const body = await req.json().catch(() => ({}));

  // Tutor sign-in help: creates the tutor account the first time, then emails a one-time code
  // (to the tutor's own address only) that sets a new password on /portal/password.
  if (body.action === "tutor_code") {
    const email = await setting(db, "tutor_email", "studio@williamparsons.me");
    // Create the tutor account for this address the first time (whatever other accounts exist).
    let { data: link, error: e2 } = await db.auth.admin.generateLink({ type: "recovery", email });
    if (e2 && /not found/i.test(e2.message)) {
      const { data: created, error } = await db.auth.admin.createUser({ email, email_confirm: true, password: crypto.randomUUID() + "Aa1!" });
      if (error || !created.user) return json({ error: error?.message ?? "Could not create the tutor" }, 500);
      await db.from("profiles").insert({ id: created.user.id, role: "tutor", display_name: "William Parsons", username: "william" });
      ({ data: link, error: e2 } = await db.auth.admin.generateLink({ type: "recovery", email }));
    }
    if (e2 || !link) return json({ error: e2?.message ?? "Could not make a code" }, 500);
    const site = await setting(db, "site_url", "https://tutoring.williamparsons.me");
    await sendMail(db, {
      to: [email],
      subject: `Your tutoring portal code: ${link.properties.email_otp}`,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1f2937"><p>Dear William,</p><p>Your code is <strong>${link.properties.email_otp}</strong>. Enter it at ${site}/portal/password with a new password. It works once, for about an hour.</p><p>If you didn't ask for this, ignore it and nothing changes.</p></div>`,
      text: `Your code is ${link.properties.email_otp}. Enter it at ${site}/portal/password.`,
    });
    return json({ sent: true });
  }

  const tutor = await tutorFrom(req, db);
  if (!tutor) return json({ error: "Only the tutor can manage accounts." }, 403);

  if (body.action === "create_student") {
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const display = String(body.display_name ?? "").trim();
    if (!USERNAME.test(username)) return json({ error: "Usernames are 3 to 31 letters, numbers, dots, dashes or underscores." }, 400);
    if (password.length < 8) return json({ error: "Use a password of at least 8 characters." }, 400);
    if (!display) return json({ error: "Add the pupil's name." }, 400);
    const { data: created, error } = await db.auth.admin.createUser({ email: `${username}@${STUDENT_DOMAIN}`, password, email_confirm: true, user_metadata: { username } });
    if (error || !created.user) return json({ error: /already/i.test(error?.message ?? "") ? "That username is taken." : (error?.message ?? "Could not create the account") }, 400);
    const id = created.user.id;
    const { error: pe } = await db.from("profiles").insert({ id, role: "student", username, display_name: display });
    if (pe) { await db.auth.admin.deleteUser(id); return json({ error: pe.message }, 500); }
    const { error: se } = await db.from("students").insert({
      id, year_group: body.year_group ?? null, school: body.school ?? null, goal: body.goal ?? null,
      interests: Array.isArray(body.interests) ? body.interests : [], parent_name: body.parent_name ?? null, parent_email: body.parent_email ?? null,
    });
    if (se) return json({ error: se.message }, 500);
    return json({ id, username });
  }

  if (body.action === "set_password") {
    const password = String(body.password ?? "");
    if (password.length < 8) return json({ error: "Use a password of at least 8 characters." }, 400);
    const { data: p } = await db.from("profiles").select("role").eq("id", body.user_id).maybeSingle();
    if (p?.role !== "student") return json({ error: "Only pupils' passwords can be reset here." }, 400);
    const { error } = await db.auth.admin.updateUserById(body.user_id, { password });
    if (error) return json({ error: error.message }, 400);
    return json({ updated: true });
  }

  return json({ error: "Unknown action" }, 400);
});
