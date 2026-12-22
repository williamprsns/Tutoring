import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { supabase } from "./supabase";
import { pushOf } from "./LivePupil";
import type { LiveSession } from "./types";

/**
 * While a lesson is running and he's on another page of the portal: a bar that takes him back, and as soon as William puts
 * something new on his screen he's taken there without pressing anything. The lesson itself lives on his dashboard.
 */
export function LiveFollow({ uid, role }: { uid: string; role: string }) {
  const [loc, navigate] = useLocation();
  const as = loc.match(/^\/tutor\/([^/]+)\/as(\/.*)?$/);
  const tutor = role === "tutor";
  const pupil = tutor ? as?.[1] : uid;
  const home = tutor ? `/tutor/${pupil}/as` : "/";
  const away = !!pupil && loc !== home && loc !== "/login" && loc !== "/password";
  const [live, setLive] = useState(false);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!away) { setLive(false); last.current = null; return; }
    let on = true;
    const check = async () => {
      if (document.hidden) return;
      const { data } = await supabase.from("live_sessions").select("id, stage, question_id, variant, game, choices, explain").eq("student_id", pupil!).eq("status", "live").eq("practice", tutor)
        .order("created_at", { ascending: false }).limit(1);
      if (!on) return;
      const s = ((data as LiveSession[] | null) ?? [])[0];
      setLive(!!s);
      const now = s ? pushOf(s) : "";
      // The first look only notes where things stand, so he can open another page during a lesson.
      if (last.current !== null && s && now !== last.current) { navigate(home); return; }
      last.current = now;
    };
    void check();
    const t = setInterval(() => void check(), 2500);
    return () => { on = false; clearInterval(t); };
  }, [away, pupil, tutor, home]);
  if (!away || !live) return null;
  return (
    <Link href={home} className="sticky top-0 z-40 flex min-h-[48px] items-center justify-between gap-3 bg-emerald-700 px-4 py-2 font-medium !text-white !no-underline">
      <span>William is here for your lesson</span><span>Go to it →</span>
    </Link>
  );
}
