import { type FormEvent, useState } from "react";

const subjects = [
  {
    name: "A-Level Mathematics",
    result: "Edexcel — A*",
    description:
      "Help with individual topics, harder problem-solving, exam technique, timing and identifying where marks are being lost.",
  },
  {
    name: "A-Level Further Mathematics",
    result: "OCR A — A*",
    description:
      "Particularly useful for students who understand the basic methods but find unfamiliar or multi-stage questions difficult.",
  },
  {
    name: "A-Level Physics",
    result: "Eduqas — A*",
    description:
      "Conceptual understanding, mathematical problem-solving and approaching exam questions from first principles.",
  },
  {
    name: "A-Level Economics",
    result: "Edexcel A — A*",
    description:
      "Economic reasoning, chains of analysis, diagrams, application, evaluation and essay structure.",
  },
  {
    name: "GCSE Mathematics",
    result: "Grade 9",
    description:
      "From strengthening fundamentals to helping strong students push towards grades 8–9.",
  },
  {
    name: "SAT Math",
    result: "800/800 on first attempt",
    description:
      "Particularly relevant to UK or international students applying to American universities who are strong at maths but unfamiliar with Digital SAT strategy and question style.",
  },
];

function Header() {
  return (
    <header className="site-header">
      <div className="page-width header-inner">
        <a className="site-name" href="#top" data-testid="link-site-name">
          William Parsons
        </a>
        <nav className="site-nav" aria-label="Page navigation">
          <a href="#about" data-testid="link-nav-about">
            About
          </a>
          <span aria-hidden="true">·</span>
          <a href="#subjects" data-testid="link-nav-subjects">
            Subjects
          </a>
          <span aria-hidden="true">·</span>
          <a href="#contact" data-testid="link-nav-contact">
            Contact
          </a>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="page-title">
      <img
        className="portrait-placeholder"
        src={`${import.meta.env.BASE_URL}william-parsons-profile.jpg`}
        alt="William Parsons"
      />
      <p className="eyebrow">Online tutoring</p>
      <h1 id="page-title">William Parsons</h1>
      <p className="hero-subtitle">
        Maths, Further Maths, Physics, Economics &amp; SAT tutoring
      </p>
      <p className="hero-introduction">
        I&apos;m currently taking a gap year after leaving Eton College in 2026. I
        offer online tutoring to GCSE, A-Level and SAT students, particularly
        where I think my recent experience of the same exams can be useful.
      </p>
      <p className="evidence-line">
        4 A*s at A Level · 800/800 SAT Math · 8 grade 9s at GCSE
      </p>
      <a className="text-link" href="#contact" data-testid="link-hero-contact">
        Get in touch <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}

function SectionHeading({ children }: { children: string }) {
  return <h2 className="section-heading">{children}</h2>;
}

function WhyITutor() {
  return (
    <section className="content-section" id="about" aria-labelledby="why-title">
      <SectionHeading>Why I tutor</SectionHeading>
      <div className="prose" id="why-title">
        <p>
          I only recently finished school myself, which is a large part of what
          I think I can offer as a tutor.
        </p>
        <p>
          I remember what it feels like to encounter these topics for the first
          time, prepare for the current specifications, work out which revision
          techniques actually help, and make the transition from understanding
          a topic in class to being able to answer difficult questions under
          exam conditions.
        </p>
        <p>
          I&apos;m not a qualified teacher and don&apos;t try to present myself as one.
          Instead, I hope to be a useful additional source of explanation,
          questioning and support for students who would benefit from someone
          slightly further along the same path.
        </p>
      </div>
    </section>
  );
}

function AcademicBackground() {
  return (
    <section
      className="content-section"
      id="academic-background"
      aria-labelledby="academic-title"
    >
      <SectionHeading>Academic background</SectionHeading>
      <div className="academic-list" id="academic-title">
        <article className="academic-row">
          <h3>A Levels — Eton College, 2026</h3>
          <p>
            Mathematics — <strong>A*</strong>
            <br />
            Further Mathematics — <strong>A*</strong>
            <br />
            Physics — <strong>A*</strong>
            <br />
            Economics — <strong>A*</strong>
          </p>
        </article>
        <article className="academic-row">
          <h3>SAT</h3>
          <p>
            Math — <strong>800/800, first attempt</strong>
          </p>
        </article>
        <article className="academic-row">
          <h3>GCSE</h3>
          <p>
            <strong>8 grade 9s and 2 grade 8s</strong>
            <br />
            Including:
            <br />
            Mathematics — <strong>9</strong>
            <br />
            Physics — <strong>9</strong>
          </p>
        </article>
        <article className="academic-row">
          <h3>Cambridge Economics admissions</h3>
          <p>
            I applied to read Economics at Queens&apos; College, Cambridge. My
            TMUA score was in the <strong>highest quintile of applicants to
            Queens&apos; College</strong>, and my average interview score was in
            the <strong>second-highest quintile</strong>. My application was
            subsequently placed in the Winter Pool.
          </p>
        </article>
      </div>
    </section>
  );
}

function Subjects() {
  return (
    <section className="content-section" id="subjects" aria-labelledby="subjects-title">
      <SectionHeading>What I can help with</SectionHeading>
      <div className="subject-list" id="subjects-title">
        {subjects.map((subject) => (
          <article className="subject-row" key={subject.name}>
            <h3>{subject.name}</h3>
            <p className="subject-result">
              <strong>{subject.result}</strong>
            </p>
            <p>{subject.description}</p>
          </article>
        ))}
      </div>
      <p className="note">
        These are the specifications I studied myself. I&apos;m happy to discuss
        closely related exam boards where the underlying content overlaps, but
        will always be clear about where I have direct experience.
      </p>
    </section>
  );
}

function HowITutor() {
  return (
    <section className="content-section" id="how-i-tutor" aria-labelledby="tutor-title">
      <SectionHeading>How I tutor</SectionHeading>
      <div className="prose" id="tutor-title">
        <p>
          I don&apos;t follow a comprehensive pre-written programme with every
          student. I would rather work out what is actually preventing that
          particular student from progressing and adapt as that changes over
          time.
        </p>
        <p>
          A large part of my approach is therefore based on questions. Rather
          than spending an hour talking at a student, I&apos;ll ask them to explain
          why they took a particular step, what assumption they are making,
          what would happen if part of the problem changed, or how they might
          check whether their answer makes sense.
        </p>
        <p>
          This is partly a Socratic approach: questioning is often the easiest
          way to discover whether somebody genuinely understands an idea or has
          simply learnt a procedure for answering a familiar type of question.
        </p>
        <p>
          Some lessons might therefore involve going back and rebuilding an idea
          from first principles. Others might consist almost entirely of
          difficult exam questions. Near an exam, the emphasis might move
          towards timing, technique and recurring mistakes.
        </p>
        <p>
          Where useful, I&apos;ll suggest targeted material or questions to work
          through outside lessons rather than setting work for the sake of it.
        </p>
        <h3 className="subheading">Between lessons</h3>
        <p>
          I also don&apos;t want the relationship to exist for only one hour each
          week. Students are welcome to send me short questions if they get
          stuck between lessons, and I&apos;m happy to stay in contact with parents
          where appropriate so that I understand how things are progressing at
          school and what might need attention next.
        </p>
        <p>
          Obviously this isn&apos;t intended to mean 24-hour instant support, but I
          want students to feel comfortable asking for help rather than saving
          every small problem until the next lesson.
        </p>
      </div>
    </section>
  );
}

function AboutMe() {
  return (
    <section className="content-section" aria-labelledby="about-me-title">
      <SectionHeading>About me</SectionHeading>
      <div className="prose" id="about-me-title">
        <p>
          I graduated from Eton College in 2026 after studying Mathematics,
          Further Mathematics, Physics and Economics at A Level. I&apos;m spending
          my gap year continuing my own academic interests and tutoring students
          who are going through many of the exams I have only recently completed
          myself.
        </p>
        <p>
          I have always enjoyed subjects where understanding comes from
          questioning assumptions and working from first principles. I hope to
          offer something a little different from a traditional tutor: enough
          distance to guide a student, but enough recent experience to understand
          the pressures and frustrations of their current academic life.
        </p>
      </div>
    </section>
  );
}

function Contact() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <section className="content-section contact-section" id="contact" aria-labelledby="contact-title">
      <SectionHeading>Contact</SectionHeading>
      <div className="prose" id="contact-title">
        <p>
          If you think I might be useful, please send a little information
          below. I&apos;ll reply to arrange a short conversation with the student
          and/or parent before any regular lessons are arranged.
        </p>
      </div>
      {submitted ? (
        <div className="success-message" role="status" data-testid="status-contact-success">
          <strong>Thank you for getting in touch.</strong>
          <p>I&apos;ll read your note and reply as soon as I can.</p>
          <button
            className="text-button"
            type="button"
            onClick={() => setSubmitted(false)}
            data-testid="button-send-another"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form className="contact-form" onSubmit={handleSubmit} data-testid="form-contact">
          <div className="form-field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" required data-testid="input-name" />
          </div>
          <div className="form-field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" required data-testid="input-email" />
          </div>
          <div className="form-field">
            <label htmlFor="student-details">A little about the student</label>
            <textarea
              id="student-details"
              name="student-details"
              rows={5}
              placeholder="Year group, subject and what you would like help with"
              required
              data-testid="textarea-student-details"
            />
          </div>
          <button className="text-button submit-button" type="submit" data-testid="button-submit-contact">
            Send message <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
    </section>
  );
}

function App() {
  return (
    <div className="site-shell">
      <Header />
      <main className="page-width">
        <Hero />
        <WhyITutor />
        <AcademicBackground />
        <Subjects />
        <HowITutor />
        <AboutMe />
        <Contact />
      </main>
      <footer className="site-footer">
        <div className="page-width">
          <span>William Parsons</span>
          <a href="#top" data-testid="link-back-to-top">
            Back to top ↑
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;