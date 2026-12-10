import { createClient } from "@supabase/supabase-js";

// The tutoring project's URL and public (anon) key. Both are safe to ship in the browser:
// row-level security decides what each signed-in person can read or change.
const URL = import.meta.env.VITE_TUTORING_SUPABASE_URL ?? "https://vhnbnayygcvmwdxijgik.supabase.co";
const ANON =
  import.meta.env.VITE_TUTORING_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZobmJuYXl5Z2N2bXdkeGlqZ2lrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MzI3NDUsImV4cCI6MjExMjUwODc0NX0.ETaoUO1KOc7yQvebK80DBrepYhKeIgAWxwC2-dAckXc";

export const supabase = createClient(URL, ANON, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "wp-tutoring-auth" },
});

/** Pupils type a username; behind the scenes it's this hidden email address. */
export const STUDENT_DOMAIN = "students.tutor.williamparsons.me";
export const loginEmail = (who: string) => (who.includes("@") ? who.trim().toLowerCase() : `${who.trim().toLowerCase()}@${STUDENT_DOMAIN}`);

/** Calls one of the tutoring Edge Functions with the signed-in session. Returns { error } on failure. */
export async function callFunction<T = Record<string, unknown>>(name: string, body: Record<string, unknown>): Promise<T & { error?: string }> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = "Something went wrong. Try again.";
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) message = ((await ctx.json()) as { error?: string }).error ?? message;
    } catch {
      /* keep the default message */
    }
    return { error: message } as T & { error?: string };
  }
  return data as T & { error?: string };
}
