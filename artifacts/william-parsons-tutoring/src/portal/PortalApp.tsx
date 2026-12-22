import { useEffect, useRef } from "react";
import { Redirect, Route, Switch, useLocation } from "wouter";
import { PupilLesson } from "./PupilLesson";
import { PupilHomework } from "./Homework";
import { PackEditor } from "./PackEditor";
import { useAuth as useAuthHW } from "./ui";
function HomeHomework({ lessonId }: { lessonId: string }) { const { profile } = useAuthHW(); return profile ? <PupilHomework key={lessonId} lessonId={lessonId} studentId={profile.id} /> : null; }
import { VisualAudit } from "./VisualAudit";
import { LessonPreview } from "./LessonPreview";
import { supabase } from "./supabase";
import { beacon, pageName } from "./live";
import { LiveFollow } from "./LiveFollow";
import { AuthProvider, Loading, Shell, useAuth } from "./ui";
import { SignIn, TutorPassword } from "./SignIn";
import { TutorHome } from "./TutorHome";
import { TutorStudent } from "./TutorStudent";
import { StudentHome } from "./StudentHome";
import { Task } from "./Task";
import { Teach } from "./Teach";
import { LiveTutor } from "./LiveTutor";
import { LiveSummary } from "./LiveSummary";
import { QuestionBankPage } from "./QuestionBank";

/** The signed-in side of the tutoring site, mounted at /portal. */
export function PortalApp() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}

function Routes() {
  const { session, profile, loading } = useAuth();
  if (loading) return <Shell><Loading /></Shell>;
  return (
    <>
    {profile && <PresenceBeacon role={profile.role} />}
    {profile && <LiveFollow uid={profile.id} role={profile.role} />}
    <Switch>
      <Route path="/password" component={TutorPassword} />
      <Route path="/login">{session && profile ? <Redirect to="/" /> : <SignIn />}</Route>
      <Route>
        {!session ? <Redirect to="/login" /> : !profile ? (
          <Shell><p>This account isn't set up yet. Ask William.</p></Shell>
        ) : profile.role === "tutor" ? (
          <Switch>
            <Route path="/tutor/questions" component={QuestionBankPage} />
            <Route path="/tutor/:id/as">{(p) => <StudentHome key={p.id} studentId={p.id} preview />}</Route>
            <Route path="/tutor/:id/as/homework/:lid">{(p) => <PupilHomework key={p.lid} lessonId={p.lid} studentId={p.id} preview />}</Route>
            <Route path="/tutor/:id/as/preview/:lid">{(p) => <LessonPreview key={p.lid} lessonId={p.lid} studentId={p.id} preview />}</Route>
            <Route path="/tutor/:id/as/lesson/:sid">{(p) => <PupilLesson key={p.sid} sessionId={p.sid} studentId={p.id} preview />}</Route>
            <Route path="/tutor/:id/as/live">{(p) => <Redirect to={`/tutor/${p.id}/as`} />}</Route>
            <Route path="/tutor/:id/as/task/:wid">{(p) => <Task key={p.wid} id={p.wid} studentId={p.id} preview />}</Route>
            <Route path="/tutor/:id/live/:wid">{(p) => <LiveTutor key={p.wid} studentId={p.id} assignmentId={p.wid} />}</Route>
            <Route path="/tutor/:id/lesson/:sid">{(p) => <LiveSummary key={p.sid} studentId={p.id} sessionId={p.sid} />}</Route>
            <Route path="/tutor/visuals-check/:wid">{(p) => <VisualAudit assignmentId={p.wid} />}</Route>
            <Route path="/tutor/:id/edit/:wid">{(p) => <PackEditor key={p.wid} studentId={p.id} assignmentId={p.wid} />}</Route>
            <Route path="/tutor/:id/teach/:wid">{(p) => <Teach studentId={p.id} assignmentId={p.wid} />}</Route>
            <Route path="/tutor/:id">{(p) => <TutorStudent id={p.id} />}</Route>
            <Route path="/tutor" component={TutorHome} />
            <Route><Redirect to="/tutor" /></Route>
          </Switch>
        ) : (
          <Switch>
            <Route path="/live"><Redirect to="/" /></Route>
            <Route path="/homework/:lid">{(p) => <HomeHomework lessonId={p.lid} />}</Route>
            <Route path="/lesson/:sid">{(p) => <PupilLesson key={p.sid} sessionId={p.sid} />}</Route>
            <Route path="/preview/:lid">{(p) => <LessonPreview key={p.lid} lessonId={p.lid} />}</Route>
            <Route path="/task/:id">{(p) => <Task id={p.id} />}</Route>
            <Route path="/">{() => <StudentHome />}</Route>
            <Route><Redirect to="/" /></Route>
          </Switch>
        )}
      </Route>
    </Switch>
    </>
  );
}

/**
 * Tells William's live console which page the pupil is on, every few seconds and on every change.
 * The pupil sends it through live_ping(); in "View as" William's own tab writes it for a practice run.
 */
function PresenceBeacon({ role }: { role: string }) {
  const [loc] = useLocation();
  const locRef = useRef(loc);
  locRef.current = loc;
  useEffect(() => {
    const preview = role === "tutor";
    let practiceId: string | null = null;
    let checked = 0;
    let alive = true;
    const send = async () => {
      const path = locRef.current;
      const asMatch = path.match(/^\/tutor\/([^/]+)\/as(\/|$)/);
      if (preview && !asMatch) return;
      const page = pageName(path) + (document.hidden ? " (another tab or app)" : "");
      const key = page.startsWith("live lesson") ? beacon.key : null;
      const tool = page.startsWith("live lesson") ? beacon.tool : null;
      if (!preview) { await supabase.rpc("live_ping", { p_page: page, p_key: key, p_tool: tool }); return; }
      if (!practiceId || Date.now() - checked > 10000) {
        const { data } = await supabase.from("live_sessions").select("id").eq("student_id", asMatch![1]).eq("status", "live").eq("practice", true)
          .order("created_at", { ascending: false }).limit(1);
        practiceId = ((data as { id: string }[] | null) ?? [])[0]?.id ?? null;
        checked = Date.now();
      }
      if (practiceId && alive) await supabase.from("live_presence").upsert({ session_id: practiceId, page, question_key: key, tool, seen_at: new Date().toISOString() });
    };
    let pending = false;
    beacon.bump = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; void send(); }, 300); };
    void send();
    const t = setInterval(() => void send(), 5000);
    const vis = () => void send();
    document.addEventListener("visibilitychange", vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener("visibilitychange", vis); beacon.bump = () => {}; };
  }, [role]);
  useEffect(() => { beacon.bump(); }, [loc]);
  return null;
}
