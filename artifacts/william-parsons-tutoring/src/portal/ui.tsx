import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "wouter";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { Profile } from "./types";

type Auth = { session: Session | null; profile: Profile | null; loading: boolean; refresh: () => Promise<void> };
const AuthContext = createContext<Auth>({ session: null, profile: null, loading: true, refresh: async () => {} });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(s: Session | null) {
    setSession(s);
    if (!s) { setProfile(null); setLoading(false); return; }
    const { data } = await supabase.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    setProfile((data as Profile | null) ?? null);
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { void load(s); });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, profile, loading, refresh: async () => load((await supabase.auth.getSession()).data.session) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function Shell({ title, children, back, wide = false }: { title?: string; children: ReactNode; back?: { href: string; label: string }; wide?: boolean }) {
  const { profile } = useAuth();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className={`mx-auto flex ${wide ? "max-w-[1500px]" : "max-w-4xl"} items-center justify-between gap-3 px-4 py-3`}>
          <Link href="/" className="font-medium text-primary">Tutoring</Link>
          {profile && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span>{profile.display_name}</span>
              <button type="button" className="min-h-[44px] px-2 underline" onClick={() => supabase.auth.signOut()}>Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className={`mx-auto ${wide ? "max-w-[1500px]" : "max-w-4xl"} px-4 py-6`}>
        {back && <Link href={back.href} className="mb-3 inline-flex min-h-[44px] items-center text-sm text-primary">← {back.label}</Link>}
        {title && <h1 className="mb-2 !text-3xl font-semibold !leading-tight">{title}</h1>}
        {children}
      </main>
    </div>
  );
}

export const card = "rounded-md border border-border bg-card p-4";
export const input = "mt-1 block min-h-[44px] w-full rounded-md border border-input bg-card px-3 text-base outline-none focus:border-ring focus:ring-2 focus:ring-ring/20";
export const btn = "inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium !text-primary-foreground !no-underline hover:opacity-90 disabled:opacity-50";
export const btnGhost = "inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-background disabled:opacity-50";
export const label = "block text-sm";

export function ErrorNote({ text }: { text: string | null }) {
  return text ? <p role="alert" className="mt-2 text-sm text-red-700">{text}</p> : null;
}

/** A progress bar with its number written out, for screen readers and for clarity. */
export function Bar({ value, max, label: l }: { value: number; max: number; label: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{l}</span><span className="text-muted-foreground">{pct}%</span></div>
      <div className="h-3 overflow-hidden rounded-full bg-border" role="progressbar" aria-label={l} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Loading() {
  return <p className="text-sm text-muted-foreground">Loading…</p>;
}
