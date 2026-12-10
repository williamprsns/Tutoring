import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { callFunction, loginEmail, supabase } from "./supabase";
import { btn, btnGhost, card, ErrorNote, input, label, Shell } from "./ui";

export function SignIn() {
  const [, go] = useLocation();
  const [who, setWho] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: loginEmail(who), password });
    setBusy(false);
    if (err) { setError("That username and password don't match. Check them and try again."); return; }
    go("/");
  }

  return (
    <Shell>
      <div className={`${card} mx-auto max-w-sm`}>
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Pupils use the username William gave you.</p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className={label}>Username<input className={input} value={who} onChange={(e) => setWho(e.target.value)} autoComplete="username" autoCapitalize="none" required /></label>
          <label className={label}>Password<input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
          <button className={`${btn} w-full`} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <ErrorNote text={error} />
        </form>
        <p className="mt-4 text-sm text-muted-foreground">Forgotten your password? Ask William to set a new one.</p>
        <Link href="/password" className="mt-1 inline-flex min-h-[44px] items-center text-sm text-primary">Tutor: get a sign-in code</Link>
      </div>
    </Shell>
  );
}

/** Tutor only: emails a one-time code to the tutor's address, then sets a new password with it. */
export function TutorPassword() {
  const [, go] = useLocation();
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("studio@williamparsons.me");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true); setError(null);
    const r = await callFunction("admin-users", { action: "tutor_code" });
    setBusy(false);
    if (r.error) { setError(r.error); return; }
    setSent(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (password.length < 10) { setError("Use at least 10 characters."); return; }
    setBusy(true); setError(null);
    const { error: v } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "recovery" });
    if (v) { setBusy(false); setError("That code didn't work. It may have expired: send a new one."); return; }
    const { error: u } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (u) { setError(u.message); return; }
    go("/");
  }

  return (
    <Shell back={{ href: "/login", label: "Sign in" }}>
      <div className={`${card} mx-auto max-w-sm`}>
        <h1 className="text-xl font-semibold">Tutor sign-in code</h1>
        <p className="mt-1 text-sm text-muted-foreground">A code goes to the tutor's email address only. Use it to set a new password.</p>
        {!sent ? (
          <button type="button" className={`${btn} mt-4 w-full`} onClick={send} disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
        ) : (
          <form onSubmit={save} className="mt-4 space-y-3">
            <label className={label}>Tutor email<input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className={label}>Code from the email<input className={input} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required /></label>
            <label className={label}>New password<input className={input} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            <button className={`${btn} w-full`} disabled={busy}>{busy ? "Saving…" : "Set password and sign in"}</button>
            <button type="button" className={`${btnGhost} w-full`} onClick={send} disabled={busy}>Send another code</button>
          </form>
        )}
        <ErrorNote text={error} />
      </div>
    </Shell>
  );
}
