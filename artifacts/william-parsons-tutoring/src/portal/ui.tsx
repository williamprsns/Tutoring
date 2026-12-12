import { createContext, useContext, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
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

// ---------- Back button that goes to the page you actually came from ----------
// Each page view is recorded for this browser tab. Going back pops it, so the stack mirrors the tab's history.
const NAV = "wp-portal-nav";
const readNav = (): string[] => { try { return JSON.parse(sessionStorage.getItem(NAV) ?? "[]") as string[]; } catch { return []; } };
function trackNav(full: string) {
  const s = readNav();
  const path = (u: string) => u.split("?")[0];
  if (s[s.length - 1] === full) return;
  if (s[s.length - 2] === full) s.pop();                                   // went back
  else if (s.length && path(s[s.length - 1]) === path(full)) s[s.length - 1] = full; // same page, new tab/filter
  else s.push(full);
  try { sessionStorage.setItem(NAV, JSON.stringify(s.slice(-60))); } catch { /* private mode: fall back to the fixed link */ }
}

/** "← Back": the previous page in this tab if there is one, otherwise the page's usual parent. */
function BackLink({ href, label }: { href: string; label: string }) {
  const s = readNav();
  const prev = s.length > 1 ? s[s.length - 2] : null;
  const parent = `/portal${href === "/" ? "" : href}`;
  const text = !prev || prev.split("?")[0] === parent || prev.split("?")[0] === href ? label : "Back";
  return (
    <Link href={href} className="mb-3 inline-flex min-h-[44px] items-center text-sm text-primary"
      onClick={(e: MouseEvent) => { if (prev && window.history.length > 1) { e.preventDefault(); window.history.back(); } }}>← {text}</Link>
  );
}

export function Shell({ title, children, back, wide = false }: { title?: string; children: ReactNode; back?: { href: string; label: string }; wide?: boolean }) {
  const { profile } = useAuth();
  const [loc] = useLocation();
  const search = useSearch();
  useEffect(() => { trackNav(window.location.pathname + window.location.search); }, [loc, search]);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className={`mx-auto flex ${wide ? "max-w-[1500px]" : "max-w-4xl"} items-center justify-between gap-3 px-4 py-3`}>
          <Link href="/" className="font-medium text-primary">Tutoring</Link>
          {profile?.role === "tutor" && (
            <nav aria-label="Main" className="mr-auto flex items-center gap-1 text-sm">
              {([["/tutor", "Pupils"], ["/tutor/questions", "Question bank"]] as const).map(([href, l]) => {
                const here = href === "/tutor" ? loc === "/tutor" : loc.startsWith(href);
                return <Link key={href} href={href} aria-current={here ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-md px-2 ${here ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{l}</Link>;
              })}
            </nav>
          )}
          {profile && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="hidden sm:inline">{profile.display_name}</span>
              <button type="button" className="min-h-[44px] px-2 underline" onClick={() => supabase.auth.signOut()}>Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className={`mx-auto ${wide ? "max-w-[1500px]" : "max-w-4xl"} px-4 py-6`}>
        {back && <BackLink href={back.href} label={back.label} />}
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
