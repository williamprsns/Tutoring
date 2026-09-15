import { type FormEvent, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, Linkedin, Mail, Menu, Plus, Share2, X } from 'lucide-react';
import { Link, Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

const navItems = [
  ['About', '#about'],
  ['Subjects', '#subjects'],
  ['How I tutor', '#how-i-tutor'],
  ['For parents', '#parents'],
  ['Results', '#results'],
  ['FAQ', '#faq'],
  ['Contact', '#contact'],
] as const;

const subjects = [
  { slug: 'mathematics', title: 'A-Level Mathematics', badge: 'Edexcel · A*', text: 'Support ranging from rebuilding core understanding to tackling difficult unfamiliar problems, improving speed, reducing careless errors and refining exam technique.' },
  { slug: 'further-mathematics', title: 'A-Level Further Mathematics', badge: 'OCR A · A*', text: 'Particularly suited to students who understand standard methods but want help developing the deeper problem-solving ability required by the hardest questions.' },
  { slug: 'physics', title: 'A-Level Physics', badge: 'Eduqas · A*', text: 'Conceptual understanding, mathematical problem solving and exam technique, with an emphasis on understanding why physical relationships work rather than merely learning equations.' },
  { slug: 'economics', title: 'A-Level Economics', badge: 'Edexcel A · A*', text: 'Help with economic reasoning, diagrams, chains of analysis, application, evaluation and essay structure. I place particular emphasis on turning interesting economic ideas into answers that actually earn marks.' },
  { slug: 'gcse-mathematics', title: 'GCSE Mathematics', badge: 'Grade 9', text: 'For students aiming to strengthen fundamentals, improve confidence or push from a strong grade toward an 8 or 9.' },
  { slug: 'sat-math', title: 'SAT Math', badge: '800 / 800 · First attempt', text: 'Especially suited to UK and international students applying to US universities who are academically strong but unfamiliar with the format, timing and strategy of the Digital SAT.' },
];

const faqItems = [
  ['Do you tutor entirely online?', 'Yes. Lessons are designed to work effectively online, allowing students to continue consistently wherever they are based.'],
  ['Which exam boards do you teach?', 'My own recent A-Level experience is Edexcel Mathematics, OCR A Further Mathematics, Eduqas Physics and Edexcel Economics A. I can also support students following closely related specifications where the content overlaps, but I am always transparent about where my first-hand exam-board experience lies.'],
  ['Do you teach students who are already getting high grades?', 'Yes. Much of my tutoring is designed for exactly this situation: students who broadly understand the course but want help tackling harder questions, developing stronger reasoning, eliminating avoidable mistakes or moving from a good grade to an exceptional one.'],
  ['Do you only tutor very high-achieving students?', 'No. The approach adapts to the individual. Some students need extension and difficult problem-solving; others need confidence and a clearer understanding of the fundamentals.'],
  ['Do you set homework?', 'When it is useful. I prefer targeted practice chosen for a specific reason rather than large amounts of work for its own sake.'],
  ['Can students contact you between lessons?', 'Students can send short academic questions between sessions within the communication arrangements agreed with the student and parent. Longer pieces of work are normally addressed during lessons.'],
  ['Do you offer Mandarin-language tutoring?', 'Lessons are primarily conducted in English. I speak conversational Mandarin and can use it where helpful for clarification or communication, but I do not advertise myself as a fully bilingual academic tutor.'],
  ['How long are lessons?', 'Most lessons are approximately one hour, although the best arrangement can be discussed depending on the student’s age, subject and needs.'],
  ['Do you offer reduced-fee tuition?', 'I keep a limited number of reduced-fee places where regular tuition would otherwise be financially difficult. Families are welcome to ask confidentially.'],
];

const detailCopy: Record<string, { label: string; intro: string; focus: string[] }> = {
  mathematics: { label: 'A-Level Mathematics', intro: 'A calm, rigorous space to move from knowing a method to knowing when, why and how to use it.', focus: ['Rebuilding core understanding without losing momentum', 'Unfamiliar problems, proof and multi-step reasoning', 'Speed, accuracy and exam technique under time pressure'] },
  'further-mathematics': { label: 'A-Level Further Mathematics', intro: 'For students who enjoy mathematics and want to develop the deeper problem-solving habits the hardest questions demand.', focus: ['Connecting ideas across pure, mechanics and statistics', 'Learning to explore a problem before reaching for a method', 'Stretch work that is purposeful rather than performative'] },
  physics: { label: 'A-Level Physics', intro: 'Physics becomes more manageable when the equations are connected to a physical picture and a clear chain of reasoning.', focus: ['First-principles explanations and conceptual clarity', 'Mathematical modelling and unfamiliar applications', 'Turning working into clear, mark-earning answers'] },
  economics: { label: 'A-Level Economics', intro: 'A structured approach to moving from an interesting economic idea to an answer that is precise, applied and rewarded.', focus: ['Diagrams, chains of analysis and evaluation', 'Applying theory to the question rather than reciting it', 'Essay structure, judgement and exam timing'] },
  'gcse-mathematics': { label: 'GCSE Mathematics', intro: 'Patient, practical support for strengthening fundamentals, building confidence and turning avoidable mistakes into reliable marks.', focus: ['Finding the step where a concept starts to feel uncertain', 'Fluency with core methods and problem-solving', 'Moving from a strong grade towards an 8 or 9'] },
  'sat-math': { label: 'SAT Math', intro: 'Focused preparation for academically strong students who want to understand the Digital SAT’s format, timing and strategy.', focus: ['Question selection and pacing across the adaptive test', 'Efficient methods without sacrificing understanding', 'Targeted practice built around recurring errors'] },
};

function scrollToSection(id: string, closeMenu?: () => void) {
  closeMenu?.();
  document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
}

function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="topbar">
      <div className="container nav-inner">
        <a className="brand" href="#home" onClick={() => scrollToSection('#home', () => setOpen(false))} data-testid="link-brand">
          <span className="brand-mark">W</span>
          <span>William Parsons Tutoring</span>
        </a>
        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map(([label, href]) => <a key={href} href={href} onClick={() => scrollToSection(href)} data-testid={`link-nav-${label.toLowerCase().replaceAll(' ', '-')}`}>{label}</a>)}
        </nav>
        <a className="nav-cta" href="#contact" onClick={() => scrollToSection('#contact')} data-testid="link-nav-introduction">Arrange an introduction</a>
        <button className="menu-toggle" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close menu' : 'Open menu'} data-testid="button-menu-toggle">
          {open ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
        </button>
      </div>
      {open && <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map(([label, href]) => <a key={href} href={href} onClick={() => scrollToSection(href, () => setOpen(false))} data-testid={`link-mobile-${label.toLowerCase().replaceAll(' ', '-')}`}>{label}</a>)}
        <a className="button-primary" href="#contact" onClick={() => scrollToSection('#contact', () => setOpen(false))} data-testid="link-mobile-contact">Book an introductory conversation <ArrowRight size={14} /></a>
      </nav>}
    </header>
  );
}

function Hero() {
  return (
    <>
      <section className="hero" id="home">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow reveal">Online private tutoring</div>
            <h1 className="display reveal reveal-delay-1">Tutoring built around the student, not a lesson plan.</h1>
            <p className="hero-lead reveal reveal-delay-2">Personalised online tutoring in Mathematics, Further Mathematics, Physics, Economics and SAT Math from a recent Eton graduate with 4 A*s at A Level and an 800 SAT Math score.</p>
            <p className="subject-line reveal reveal-delay-2">A-Level Mathematics · Further Mathematics · Physics · Economics · GCSE Mathematics · SAT Math</p>
            <div className="actions reveal reveal-delay-3">
              <a className="button-primary" href="#contact" onClick={() => scrollToSection('#contact')} data-testid="button-hero-book">Book an introductory conversation <ArrowRight size={15} /></a>
              <a className="button-secondary" href="#how-i-tutor" onClick={() => scrollToSection('#how-i-tutor')} data-testid="link-hero-how-i-tutor">How I tutor <ArrowRight size={14} /></a>
            </div>
            <div className="hero-points reveal reveal-delay-3">
              {['4 A*s at A Level', '800/800 SAT Math — first attempt', 'Eton College, 2026'].map((point, index) => <div className="hero-point" key={point} data-testid={`text-hero-credibility-${index}`}>{point}</div>)}
            </div>
          </div>
          <div className="portrait-wrap reveal reveal-delay-2">
            <div className="portrait" data-testid="img-portrait-placeholder">
              <div className="portrait-placeholder"><span>Portrait<br />to follow</span></div>
            </div>
            <div className="portrait-caption"><strong>William Parsons</strong><span>Independent tutor · Online</span></div>
          </div>
        </div>
      </section>
      <section className="credibility" aria-label="Academic credentials">
        <div className="container">
          <div className="stats-grid">
            {[['4 A*', 'A-Level results'], ['800 / 800', 'SAT Math, first attempt'], ['8 Grade 9s', 'at GCSE'], ['Top Quintile', 'TMUA performance*']].map(([value, label], index) => <div className="stat" key={value} data-testid={`stat-credential-${index}`}><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div>)}
          </div>
          <p className="credibility-sub">Mathematics A* · Further Mathematics A* · Physics A* · Economics A*</p>
          <small className="credibility-note">*Exact Cambridge applicant-group wording to be confirmed before publication.</small>
        </div>
      </section>
    </>
  );
}

function Intro() {
  return <section className="section intro" id="about">
    <div className="container intro-grid">
      <div className="section-heading"><div className="eyebrow">The reason for the approach</div><h2 className="display">I sat these exams recently enough to remember what learning them actually feels like.</h2></div>
      <div className="intro-copy"><p>Many tutors know their subjects extremely well. My advantage is slightly different: I have only recently gone through the same specifications, revision cycles, difficult questions and exam pressures as the students I teach.</p><p>I remember which concepts initially felt unintuitive, which revision methods wasted time, how marks are actually lost under pressure, and what finally made difficult topics click.</p><p>My aim is not simply to explain content. It is to understand how each student thinks, identify where their reasoning breaks down, and help them become more independent and confident problem-solvers.</p><div className="pull-quote">I want students to need me less over time, not more.</div></div>
    </div>
  </section>;
}

function HowITutor() {
  const cards = [
    ['01', 'Diagnose first', 'I use questions, short problems and discussion to work out exactly where understanding begins to break down. Often the real difficulty is one step earlier than the student initially thinks.'],
    ['02', 'Learn through questions', 'I rarely want a student simply to watch me solve a problem. I ask questions such as: Why does that step work? What assumption are we making? How could you check that answer? What changes if this condition changes? This question-led, Socratic style helps students develop reasoning rather than memorising methods.'],
    ['03', 'Adapt continuously', 'Lessons respond to the student’s current schoolwork, upcoming exams, recent mistakes and changing priorities. Some weeks may require rebuilding a concept from first principles; others may focus almost entirely on difficult exam questions or timing.'],
    ['04', 'Support between lessons', 'Where useful, I set targeted material between sessions and students can send me short questions when they get stuck. I also like to remain in appropriate contact with parents so that progress, priorities and concerns can be discussed openly.'],
  ];
  return <section className="section" id="how-i-tutor">
    <div className="container">
      <div className="section-heading"><div className="eyebrow">How I tutor</div><h2 className="display">A highly personalised, question-led approach</h2><p>I do not follow one fixed programme for every student. Two people studying the same specification can struggle for completely different reasons, so lessons adapt continually as their needs change.</p></div>
      <div className="process-grid">{cards.map(([number, title, text]) => <article className="process-card" key={number}><div className="card-num">{number}</div><h3>{title}</h3><p>{text}</p></article>)}</div>
      <p className="sub-note">For younger students, communication arrangements can be agreed with parents from the outset.</p>
    </div>
  </section>;
}

function Subjects() {
  const [, setLocation] = useLocation();
  return <section className="section subjects" id="subjects">
    <div className="container">
      <div className="section-heading"><div className="eyebrow">The subjects</div><h2 className="display">Subjects</h2><p>I focus on subjects I have studied recently and at a high level myself.</p></div>
      <div className="subjects-grid">{subjects.map((subject) => <article className="subject-card" key={subject.slug} data-testid={`card-subject-${subject.slug}`}>
        <div className="subject-top"><h3>{subject.title}</h3><span className="badge">{subject.badge}</span></div>
        <p>{subject.text}</p>
        <button className="subject-link" type="button" onClick={() => setLocation(`/subjects/${subject.slug}`)} data-testid={`button-view-${subject.slug}`}>View {subject.title} tutoring <ArrowUpRight size={14} /></button>
      </article>)}</div>
    </div>
  </section>;
}

function AcademicBackground() {
  return <section className="section background-section" id="results">
    <div className="container background-grid">
      <div className="section-heading"><div className="eyebrow">Results</div><h2 className="display">Academic background</h2><p>A concise record of the subjects and admissions work I can speak about from recent first-hand experience.</p></div>
      <div className="timeline">
        <div className="timeline-row"><div className="timeline-year">A LEVELS<br />2026</div><div><h3>Eton College</h3><p><strong>Mathematics — A*</strong><br /><strong>Further Mathematics — A*</strong><br /><strong>Physics — A*</strong><br /><strong>Economics — A*</strong></p></div></div>
        <div className="timeline-row"><div className="timeline-year">SAT</div><div><h3>Math — 800/800 on first attempt</h3><p>Prepared independently alongside school and other commitments.</p></div></div>
        <div className="timeline-row"><div className="timeline-year">GCSEs</div><div><h3>8 grade 9s and 2 grade 8s</h3><p><strong>Mathematics — 9</strong><br /><strong>Physics — 9</strong></p></div></div>
        <div className="timeline-row"><div className="timeline-year">CAMBRIDGE<br />ECONOMICS</div><div><h3>Admissions process</h3><p><strong>Strong performance in the Cambridge Economics admissions process, including first-quintile TMUA and second-quintile interview feedback within the relevant applicant group.</strong></p><p className="edit-note">Internal note: Confirm exact Cambridge comparison group before publishing. Do not imply Cambridge-wide ranking unless verified.</p></div></div>
      </div>
    </div>
  </section>;
}

function About() {
  return <section className="section" id="about-me">
    <div className="container about-grid">
      <div className="section-heading"><div className="eyebrow">About me</div><h2 className="display">Close enough to remember. Far enough to guide.</h2></div>
      <div className="about-copy"><p>I graduated from Eton College in 2026 after studying Mathematics, Further Mathematics, Physics and Economics at A Level.</p><p>I have always enjoyed subjects where understanding comes from questioning assumptions and working from first principles. That has drawn me towards mathematics, economics, modelling and problem-solving both inside and outside school.</p><p>Alongside my academic work, I have pursued projects and work experience across economics, finance, technology and quantitative modelling. I also built TreeNav, a digital guide and mapping platform for outdoor visitor attractions.</p><p>During my gap year, I am continuing my own academic interests while tutoring students who are going through many of the exams and challenges I have only recently completed myself.</p><p>Because I am close in age to many of the students I teach, I hope I can offer something slightly different from a traditional tutor: enough distance to guide them, but enough recent experience to understand the pressures, habits and frustrations of their current academic life.</p><div className="languages"><h3>Languages</h3><p>English — fluent<br />Mandarin Chinese — conversational</p></div></div>
    </div>
  </section>;
}

function Parents() {
  const points = [['Clear goals', 'At the beginning, I like to understand the student’s current level, confidence, school situation and objectives rather than assume that grades alone tell the whole story.'], ['Regular communication', 'I am happy to remain in direct contact with parents and provide concise updates on progress, recurring weaknesses or areas that may need more attention.'], ['Flexible support', 'Tuition can change as the school year changes. A student may need conceptual teaching one month, exam preparation the next, and targeted help with a particular topic after that.'], ['Independence', 'My aim is not to create reliance on weekly tutoring. The best outcome is a student who becomes more confident diagnosing problems, thinking independently and managing their own learning.']];
  return <section className="section parents" id="parents">
    <div className="container">
      <div className="parent-grid"><div className="section-heading"><div className="eyebrow">For parents</div><h2 className="display">Good tuition is a three-way relationship.</h2><p>Effective tuition works best when the tutor, student and parent understand what they are trying to achieve.</p><div className="parent-cta"><p>The first conversation is an opportunity for both parent and student to decide whether the fit feels right.</p><a className="button-primary" href="#contact" onClick={() => scrollToSection('#contact')} data-testid="button-parent-intro">Arrange an introductory conversation <ArrowRight size={15} /></a></div></div><div className="parent-points">{points.map(([title, text]) => <div className="parent-point" key={title}><h3>{title}</h3><p>{text}</p></div>)}</div></div>
      <div className="fees"><h3>Fees</h3><p>Tuition fees are agreed following an introductory conversation and depend on the subject, level and type of support required.</p><p>I also keep a limited number of reduced-fee places for families for whom the standard rate would make regular tuition difficult. Please feel free to ask about this confidentially.</p><small>There is no charge for an initial introductory conversation.</small></div>
    </div>
  </section>;
}

function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return <section className="section" id="faq">
    <div className="container faq-grid"><div className="section-heading"><div className="eyebrow">Questions, answered</div><h2 className="display">FAQ</h2><p>A little more detail on how lessons work, who they suit and what to expect.</p></div><div className="faq-list">{faqItems.map(([question, answer], index) => <div className="faq-item" key={question}><button className="faq-question" type="button" onClick={() => setOpen(open === index ? null : index)} aria-expanded={open === index} data-testid={`button-faq-${index}`}><span>{question}</span><span className="plus">{open === index ? '−' : <Plus size={16} />}</span></button>{open === index && <div className="faq-answer" data-testid={`text-faq-answer-${index}`}>{answer}</div>}</div>)}</div></div>
  </section>;
}

function Contact() {
  const [consented, setConsented] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (consented) setSubmitted(true);
  }
  return <section className="section contact" id="contact">
    <div className="container contact-grid"><div className="contact-copy"><div className="eyebrow">Contact</div><h2 className="display">Start with a conversation</h2><p>Good tutoring depends heavily on fit. Before arranging regular lessons, I prefer to speak briefly with the student and/or parent to understand what they are looking for and whether I am likely to be useful.</p><div className="contact-details"><a href="mailto:william@example.com" data-testid="link-email"><Mail size={14} /> william@example.com</a><a href="#" onClick={(event) => event.preventDefault()} data-testid="link-linkedin"><Linkedin size={14} /> LinkedIn profile</a></div></div>
      <form className="contact-form" onSubmit={submit} data-testid="form-contact"><div className="form-grid">
        <div className="field"><label htmlFor="name">Parent / Student name</label><input id="name" name="name" required data-testid="input-name" /></div>
        <div className="field"><label htmlFor="year">Student’s year group</label><input id="year" name="year" placeholder="For example, Year 12" data-testid="input-year-group" /></div>
        <div className="field"><label htmlFor="subject">Subject</label><select id="subject" name="subject" defaultValue="" data-testid="select-subject"><option value="" disabled>Select a subject</option>{subjects.map((subject) => <option key={subject.slug}>{subject.title}</option>)}</select></div>
        <div className="field"><label htmlFor="board">Exam board</label><input id="board" name="board" placeholder="If known" data-testid="input-exam-board" /></div>
        <div className="field"><label htmlFor="level">Current grade or approximate level</label><input id="level" name="level" data-testid="input-current-level" /></div>
        <div className="field"><label htmlFor="goal">Target / goal</label><input id="goal" name="goal" data-testid="input-target" /></div>
        <div className="field full"><label htmlFor="help">What would you most like help with?</label><textarea id="help" name="help" data-testid="textarea-help" /></div>
        <div className="field"><label htmlFor="contact-method">Preferred contact method</label><select id="contact-method" name="contact-method" defaultValue="Email" data-testid="select-contact-method"><option>Email</option><option>Phone / WhatsApp</option></select></div>
        <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required data-testid="input-email" /></div>
        <div className="field full"><label htmlFor="anything">Anything else I should know?</label><textarea id="anything" name="anything" data-testid="textarea-anything-else" /></div>
        <label className="consent"><input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} data-testid="checkbox-consent" /><span>I am the student or the student’s parent/guardian and consent to being contacted about tutoring.</span></label>
      </div><div className="form-footer"><button className="button-primary" type="submit" disabled={!consented} data-testid="button-submit-contact">Request an introductory conversation <ArrowRight size={15} /></button>{submitted && <span className="form-success" data-testid="status-contact-success"><Check size={14} /> Thank you — your note is ready to be followed up.</span>}</div></form>
    </div>
  </section>;
}

function Referral() {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    const url = window.location.href;
    if (navigator.share && window.innerWidth < 700) {
      await navigator.share({ title: 'William Parsons Tutoring', text: 'Personalised online tutoring with William Parsons.', url }).catch(() => undefined);
      setCopied(true);
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }
  return <section className="referral"><div className="container referral-inner"><div><div className="eyebrow">A useful introduction</div><h2 className="display">Know someone who might benefit?</h2><p>Personal recommendations mean a great deal to me. If you know a student or family who might find this style of tutoring useful, I would be very grateful if you shared this page with them.</p></div><button className="button-primary copy-button" type="button" onClick={copyLink} data-testid="button-copy-link">{copied ? <Check size={15} /> : <Share2 size={15} />}{copied ? 'Link ready to share' : 'Copy website link'}</button></div></section>;
}

function Footer() {
  return <footer className="footer"><div className="container"><div className="footer-grid"><div><div className="footer-brand">William Parsons Tutoring</div><p>Online Mathematics · Further Mathematics · Physics · Economics · SAT Math</p></div><div><h4>Navigate</h4><nav>{navItems.slice(0, 4).map(([label, href]) => <a href={href} key={href} onClick={() => scrollToSection(href)} data-testid={`link-footer-${label.toLowerCase().replaceAll(' ', '-')}`}>{label}</a>)}</nav></div><div><h4>Reach out</h4><nav><a href="https://www.linkedin.com" target="_blank" rel="noreferrer" data-testid="link-footer-linkedin">LinkedIn</a><a href="mailto:william@example.com" data-testid="link-footer-email">Email</a><a href="#contact" onClick={() => scrollToSection('#contact')} data-testid="link-footer-contact">Contact</a></nav></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} William Parsons. All rights reserved.</span><span>Privacy&nbsp;&nbsp; Safeguarding&nbsp;&nbsp; Terms</span></div></div></footer>;
}

function Testimonials() {
  // Keep section hidden until genuine testimonials are supplied.
  const showTestimonials = false;
  const placeholders = [{ quote: '', designation: '', subject: '', result: '' }, { quote: '', designation: '', subject: '', result: '' }, { quote: '', designation: '', subject: '', result: '' }];
  if (!showTestimonials) return null;
  return <section className="section">{placeholders.map((item, index) => <article key={index}>{item.quote}</article>)}</section>;
}

function Home() {
  return <div className="site-shell"><Nav /><main><Hero /><Intro /><HowITutor /><Subjects /><AcademicBackground /><About /><Parents /><FAQ /><Contact /><Testimonials /><Referral /></main><Footer /></div>;
}

function SubjectDetail({ slug }: { slug?: string }) {
  const subject = slug ? detailCopy[slug] : undefined;
  if (!subject) return <NotFound />;
  return <div className="site-shell"><Nav /><main className="subject-detail"><div className="container detail-layout"><div><Link href="/#subjects" className="back-link" data-testid="link-back-subjects"><ChevronLeft size={15} /> All subjects</Link><div className="eyebrow">{subject.label}</div><h1 className="display">{subject.label}</h1><p className="detail-copy">{subject.intro}</p><a className="button-primary" href="/#contact" data-testid="button-detail-contact">Book an introductory conversation <ArrowRight size={15} /></a></div><div className="detail-panel"><h2>Where lessons can help</h2>{subject.focus.map((item) => <p key={item}><Check size={15} /> {item}</p>)}<div className="detail-panel"><h2>A conversation first</h2><p>Every student arrives with a different mix of strengths, habits and pressure points. An initial conversation makes it possible to understand the current situation before deciding whether regular tutoring would be useful.</p><a className="button-secondary" href="/#contact" data-testid="link-detail-question">Ask a question <ArrowRight size={14} /></a></div></div></div></main><Footer /></div>;
}

function Router() {
  return <ErrorBoundary resetKey={window.location.pathname}><Switch><Route path="/" component={Home} /><Route path="/subjects/:slug"><SubjectRoute /></Route><Route component={NotFound} /></Switch></ErrorBoundary>;
}

function SubjectRoute() {
  const [location] = useLocation();
  const slug = location.split('/').filter(Boolean).pop();
  return <SubjectDetail slug={slug} />;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;