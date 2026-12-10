import { Redirect, Route, Switch } from "wouter";
import { AuthProvider, Loading, Shell, useAuth } from "./ui";
import { SignIn, TutorPassword } from "./SignIn";
import { TutorHome } from "./TutorHome";
import { TutorStudent } from "./TutorStudent";
import { StudentHome } from "./StudentHome";
import { Task } from "./Task";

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
    <Switch>
      <Route path="/password" component={TutorPassword} />
      <Route path="/login">{session && profile ? <Redirect to="/" /> : <SignIn />}</Route>
      <Route>
        {!session ? <Redirect to="/login" /> : !profile ? (
          <Shell><p>This account isn't set up yet. Ask William.</p></Shell>
        ) : profile.role === "tutor" ? (
          <Switch>
            <Route path="/tutor/:id">{(p) => <TutorStudent id={p.id} />}</Route>
            <Route path="/tutor" component={TutorHome} />
            <Route><Redirect to="/tutor" /></Route>
          </Switch>
        ) : (
          <Switch>
            <Route path="/task/:id">{(p) => <Task id={p.id} />}</Route>
            <Route path="/" component={StudentHome} />
            <Route><Redirect to="/" /></Route>
          </Switch>
        )}
      </Route>
    </Switch>
  );
}
