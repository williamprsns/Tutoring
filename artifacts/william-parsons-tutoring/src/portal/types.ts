// Row types for the tutoring Supabase project (vhnbnayygcvmwdxijgik), from `supabase gen types`.
// Regenerate after any schema change and keep these in step with supabase/migrations.

export type Role = "tutor" | "student" | "parent";
export type SkillStatus = "not_started" | "learning" | "secure" | "mastered";
export type AssignmentKind = "practice" | "timed_test" | "simulation" | "game" | "link" | "reading";
export type AssignmentStatus = "set" | "in_progress" | "done";
export type LessonStatus = "draft" | "scheduled" | "done" | "cancelled";

export type Profile = { id: string; role: Role; username: string | null; display_name: string; created_at: string };

export type Student = {
  id: string; year_group: string | null; school: string | null; goal: string | null; interests: string[];
  profile_notes: string | null; parent_name: string | null; parent_email: string | null; notify_email: string;
  points: number; created_at: string;
  subjects: string[]; goals: string[];
  /** The one Meet room used for every online lesson. */
  meet_url: string | null;
};

export type Lesson = {
  id: string; student_id: string; starts_at: string; ends_at: string; title: string; focus: string | null;
  plan: string | null; homework: string | null; meet_url: string | null; location: string | null;
  status: LessonStatus; notified_at: string | null; reminded_at: string | null; created_at: string; updated_at: string;
  mode: "online" | "in_person"; calendar_event_id: string | null; calendar_url: string | null; invited_at: string | null; invited_email: string | null;
};

export type Skill = {
  id: string; student_id: string; subject: string; strand: string; title: string; detail: string | null;
  sort_order: number; status: SkillStatus; self_rating: number | null; lesson_id: string | null; updated_at: string;
  topic_key: string | null;
  /** School years this topic is taught in (4-8), for pitching it at his level. */
  years: number[];
  /** true = William set the status by hand; false = it follows his answers (autoStatus). */
  status_manual: boolean;
};

export type LessonTopic = { lesson_id: string; skill_id: string; position: number };

export type TopicStat = {
  topic_key: string; subject: string; answered: number; correct: number; game_answered: number; work_answered: number;
  avg_ms: number | null; recent_answered: number; recent_correct: number; last_at: string | null; lesson_answered?: number;
};

export type QuestionNote = { assignment_id: string; question_id: string; rag: "red" | "amber" | "green" | null; note: string; updated_at: string };

/** One version of a question: the core one, or its easier "steps" or harder "challenge" version. */
/** An answer widget instead of a box or options: tap numbers on a grid, build a factor tree, or build trees side by side and then type the answer (HCF, LCM). */
export type Widget = { kind: "pick"; from: number; to: number } | { kind: "tree"; root: number } | { kind: "trees"; roots: number[]; ask?: string[] } | { kind: "primetest"; n: number } | { kind: "boxes"; ask: string[] }
  /** Predict a number (optional), then finish a sentence by tapping a word for each {0}, {1}… gap. */
  | { kind: "fill"; text: string; choices: string[][]; predict?: { label: string; unit?: string };
    /** Label a drawing instead: one spot per gap, words from choices[0]. The text is the fallback. */
    diagram?: { kind: "filtration"; spots: string[] } }
  /** Put steps in order (items are stored jumbled; the key holds the right order). */
  | { kind: "order"; items: string[] }
  /** Sort items into groups (items stored jumbled). */
  | { kind: "sort"; groups: string[]; items: string[] }
  /** Fill each group's empty slots from one shared bank. Unlike sort, an item can be used in more than one group. */
  | { kind: "match"; groups: { name: string; slots: number }[]; items: string[] };
export type QVersion = { prompt: string; type: "choice" | "number" | "text"; widget?: Widget; options?: string[]; hints?: string[]; pic?: string; pen?: boolean; year?: number; iseb?: boolean };
export type Question = {
  id: string; prompt: string; type: "choice" | "number" | "text"; widget?: Widget; options?: string[]; marks?: number; image?: string; topic?: string;
  hints?: string[]; pic?: string; pen?: boolean; label?: string; steps?: QVersion; challenge?: QVersion; added_live?: boolean;
  /** School year the core version is pitched at (3-9). */
  year?: number;
  /** Core version is ISEB Pre-Test style and level. */
  iseb?: boolean;
  /** Lesson plan: which round it's in, the question it's offered beside (two neighbours with the same pair = he picks one),
   *  and the game that rounds it off. */
  loop?: number; pair?: string; then_game?: string;
  /** The question bank entry it came from (Q0001…), if any. */
  bank_id?: string;
};

export type Assignment = {
  id: string; student_id: string; kind: AssignmentKind; subject: string | null; title: string; instructions: string | null;
  url: string | null; time_limit_seconds: number | null; questions: Question[]; source: string | null; due_at: string | null;
  status: AssignmentStatus; lesson_id: string | null; points: number; homework?: boolean; created_at: string; completed_at: string | null;
};

export type Attempt = {
  id: string; assignment_id: string; student_id: string; started_at: string; finished_at: string | null;
  answers: Record<string, string>; marked: Record<string, { correct: boolean | null; answer: string }> | null;
  score: number | null; max_score: number | null; seconds_taken: number | null; timings: Record<string, number>;
};

export type Variant = "core" | "steps" | "challenge";

export type Stage = "ready" | "question" | "choice" | "game";
export type Choice = { q: string; v: Variant };

export type LiveSession = {
  id: string; student_id: string; assignment_id: string; lesson_id: string | null; question_id: string; variant: Variant;
  hints_shown: number; question_started_at: string; timer_visible: boolean; status: "live" | "ended"; practice: boolean;
  created_at: string; updated_at: string; ended_at: string | null; notes_emailed_at?: string | null;
  general_notes: string; visual: ShownVisual | null; game: string | null; pen: boolean;
  /** What William has put on his screen: nothing yet, a question, two to pick from, or a game on its own. */
  stage: Stage; choices: Choice[] | null;
  /** William has asked him to explain his thinking. */
  explain: boolean;
  /** Order of the sections on his screen; null = the default order. */
  layout: string[] | null;
  /** A practice run William took back off the record (kept, not deleted). */
  undone_at: string | null;
};
/** A visual on the pupil's screen: what to draw, and whether the working is filled in. */
export type ShownVisual = { id?: string; title: string; kind: string; params: Record<string, unknown>; reveal?: boolean };
export type VisualRow = { id: string; title: string; kind: string; params: Record<string, unknown>; note: string; created_at: string };
export type LiveMark = { session_id: string; question_id: string; rag: "red" | "amber" | "green" | null; updated_at: string };
export type LivePresence = { session_id: string; page: string; question_key: string | null; tool: Record<string, unknown> | null; seen_at: string };
export type LiveAnswer = { id: number; session_id: string; question_key: string; answer: string; correct: boolean | null; ms: number | null; at: string };
export type LiveResponse = {
  session_id: string; question_key: string; topic_key: string | null; draft: string; answer: string | null;
  correct: boolean | null; ms: number | null; submitted_at: string | null; updated_at: string;
};
/** What a lesson summary shows: a question taken off it (hidden) or added for him to look over (added). */
export type SummaryItem = { session_id: string; question_id: string; state: "hidden" | "added" | "none"; updated_at: string };
export type LiveNote = { session_id: string; question_key: string; body: string; shared: boolean; updated_at: string };

/** One piece of a lesson's homework pack: a question pack (an assignment), a game or a simulation. */
export type HomeworkItem = { id: string; student_id: string; lesson_id: string; kind: "questions" | "game" | "sim"; ref: string; title: string; position: number; done_at: string | null; created_at: string };
