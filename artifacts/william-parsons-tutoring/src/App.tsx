import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { submitContactMessage } from "@workspace/api-client-react";
import { Link, Route, Router, Switch, useLocation } from "wouter";
import { LevelPage, ResourcesHome } from "@/pages/ResourcesPages";

type Language = "en" | "zh";
type Paragraph = string | TextPart[];
type TextPart = { text: string; strong?: boolean };
type SectionKey =
  | "why"
  | "academic"
  | "subjects"
  | "tutoring"
  | "about"
  | "contact";

type AcademicRow = {
  title: string;
  paragraphs: Paragraph[];
};

type Subject = {
  name: string;
  result: string;
  description: string;
};

type PageContent = {
  name: string;
  metaTitle: string;
  metaDescription: string;
  languageLabel: string;
  languageOptions: { en: string; zh: string };
  nav: { about: string; subjects: string; contact: string; pageNavigation: string };
  hero: {
    eyebrow: string;
    backgroundLine: string;
    subtitle: string;
    introduction: Paragraph[];
    credentials: string;
    cta: string;
    imageAlt: string;
  };
  languages: { label: string; note: string };
  why: { heading: string; paragraphs: Paragraph[] };
  academic: {
    heading: string;
    intro?: string;
    rows: AcademicRow[];
    note?: string;
  };
  subjects: { heading: string; intro?: string; items: Subject[]; note: string };
  tutoring: {
    heading: string;
    paragraphs: Paragraph[];
    betweenHeading: string;
    betweenParagraphs: Paragraph[];
    parentNote?: string;
  };
  about: { heading: string; paragraphs: Paragraph[] };
  contact: {
    heading: string;
    paragraphs: Paragraph[];
    labels: { name: string; email: string; student: string };
    placeholder: string;
    submit: string;
    sending: string;
    successTitle: string;
    successBody: string;
    deliveryNote: string;
    deliveryError: string;
    emailAddress: string;
    wechat?: string;
    sendAnother: string;
    fees: string;
    referral: string;
  };
  footer: { backToTop: string };
  sectionOrder: SectionKey[];
};

const content: Record<Language, PageContent> = {
  en: {
    name: "William Parsons",
    metaTitle: "William Parsons | Online GCSE, A-Level & SAT Tutoring",
    metaDescription:
      "Online tutoring in A-Level Mathematics, Further Mathematics, Physics and Economics, GCSE Mathematics and SAT Math, informed by recent exam experience.",
    languageLabel: "Language",
    languageOptions: { en: "EN", zh: "中文" },
    nav: {
      about: "About",
      subjects: "Subjects",
      contact: "Contact",
      pageNavigation: "Page navigation",
    },
    hero: {
      eyebrow: "Online tutoring",
      backgroundLine: "Irish–Chinese background · born in Beijing",
      subtitle: "Maths, Further Maths, Physics, Economics & SAT tutoring",
      introduction: [
        "I'm currently taking a gap year after leaving Eton College in 2026. I offer online tutoring to GCSE, A-Level and SAT students, particularly where I think my recent experience of the same exams can be useful.",
      ],
      credentials: "4 A*s at A Level · 800/800 SAT Math · 8 grade 9s at GCSE",
      cta: "Get in touch",
      imageAlt: "Portrait of William Parsons",
    },
    languages: {
      label: "Languages: English; conversational Mandarin Chinese.",
      note: "Lessons would normally be conducted in English, but I can use some Mandarin where it helps with explanation or communication.",
    },
    why: {
      heading: "Why I tutor",
      paragraphs: [
        "I only recently finished school myself, which is a large part of what I think I can offer as a tutor.",
        "I remember what it feels like to encounter these topics for the first time, prepare for the current specifications, work out which revision techniques actually help, and make the transition from understanding a topic in class to being able to answer difficult questions under exam conditions.",
        "I'm not a qualified teacher and don't try to present myself as one. Instead, I hope to be a useful additional source of explanation, questioning and support for students who would benefit from someone slightly further along the same path.",
      ],
    },
    academic: {
      heading: "Academic background",
      rows: [
        {
          title: "A Levels — Eton College, 2026",
          paragraphs: [
            [
              { text: "Mathematics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "Further Mathematics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "Physics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "Economics — " },
              { text: "A*", strong: true },
            ],
          ],
        },
        {
          title: "SAT",
          paragraphs: [
            [
              { text: "Math — " },
              { text: "800/800, first attempt", strong: true },
            ],
          ],
        },
        {
          title: "GCSE",
          paragraphs: [
            [{ text: "8 grade 9s and 2 grade 8s", strong: true }],
            "Including:",
            [
              { text: "Mathematics — " },
              { text: "9", strong: true },
            ],
            [
              { text: "Physics — " },
              { text: "9", strong: true },
            ],
          ],
        },
        {
          title: "Cambridge Economics admissions",
          paragraphs: [
            "I applied to read Economics at Queens' College, Cambridge. My TMUA score was in the highest quintile of applicants to Queens' College, and my average interview score was in the second-highest quintile. My application was subsequently placed in the Winter Pool.",
          ],
        },
      ],
    },
    subjects: {
      heading: "What I can help with",
      items: [
        {
          name: "A-Level Mathematics",
          result: "OCR A — A*",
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
      ],
      note: "These are the specifications I studied myself. I'm happy to discuss closely related exam boards where the underlying content overlaps, but will always be clear about where I have direct experience.",
    },
    tutoring: {
      heading: "How I tutor",
      paragraphs: [
        "I don't follow a comprehensive pre-written programme with every student. I would rather work out what is actually preventing that particular student from progressing and adapt as that changes over time.",
        "A large part of my approach is therefore based on questions. Rather than spending an hour talking at a student, I'll ask them to explain why they took a particular step, what assumption they are making, what would happen if part of the problem changed, or how they might check whether their answer makes sense.",
        "This is partly a Socratic approach: questioning is often the easiest way to discover whether somebody genuinely understands an idea or has simply learnt a procedure for answering a familiar type of question.",
        "Some lessons might therefore involve going back and rebuilding an idea from first principles. Others might consist almost entirely of difficult exam questions. Near an exam, the emphasis might move towards timing, technique and recurring mistakes.",
        "Where useful, I'll suggest targeted material or questions to work through outside lessons rather than setting work for the sake of it.",
      ],
      betweenHeading: "Between lessons",
      betweenParagraphs: [
        "I also don't want the relationship to exist for only one hour each week. Students are welcome to send me short questions if they get stuck between lessons, and I'm happy to stay in contact with parents where appropriate so that I understand how things are progressing at school and what might need attention next.",
        "Obviously this isn't intended to mean 24-hour instant support, but I want students to feel comfortable asking for help rather than saving every small problem until the next lesson.",
      ],
    },
    about: {
      heading: "A little about me",
      paragraphs: [
        "Outside schoolwork, most of my interests sit somewhere around economics, mathematics, finance, technology and building things.",
        "I've undertaken work experience across economics and finance and built TreeNav, a digital guide and mapping platform for outdoor visitor attractions. During my gap year I'm continuing these interests, working on my university applications and travelling where possible.",
        "Tutoring fits naturally alongside that: it lets me keep working with subjects I genuinely enjoy while hopefully making the rather recent experience I've gained useful to somebody else.",
      ],
    },
    contact: {
      heading: "Get in touch",
      paragraphs: [
        "If you think I might be useful to you or your child, feel free to get in touch. I'm very happy to have a short conversation first about what they're studying, where they're finding difficulty and whether I seem like the right fit.",
      ],
      labels: {
        name: "Name",
        email: "Email address",
        student: "A little about the student",
      },
      placeholder: "Year group, subject and what you would like help with",
      submit: "Send message",
      sending: "Sending message…",
      successTitle: "Your message has been sent.",
      successBody: "It has been sent to william1.parsons@outlook.com. I'll reply as soon as I can.",
      deliveryNote: "The Send message button sends these details directly to my inbox. You can also email me directly at",
      deliveryError: "The form could not send your message. Please email me directly instead.",
      emailAddress: "william1.parsons@outlook.com",
      sendAnother: "Send another message",
      fees: "Fees can be discussed depending on the subject and circumstances; I'm also happy to be flexible where cost would otherwise make tutoring difficult.",
      referral: "If you know someone who might find this useful, please feel free to send them this page.",
    },
    footer: { backToTop: "Back to top" },
    sectionOrder: ["why", "academic", "subjects", "tutoring", "about", "contact"],
  },
  zh: {
    name: "William Parsons",
    metaTitle: "William Parsons｜英国中学课程线上辅导",
    metaDescription:
      "提供英国 A Level 数学、进阶数学、物理、经济、GCSE 数学及 SAT Math 线上辅导，结合近期亲身学习与考试经验。",
    languageLabel: "语言",
    languageOptions: { en: "EN", zh: "中文" },
    nav: {
      about: "关于",
      subjects: "课程",
      contact: "联系",
      pageNavigation: "页面导航",
    },
    hero: {
      eyebrow: "线上辅导",
      backgroundLine: "中爱家庭背景 · 生于北京",
      subtitle: "英国中学课程与考试辅导",
      introduction: [
        "我于2026年从英国伊顿公学（Eton College）毕业，目前处于间隔年。我主要为正在学习英国中学课程的学生提供数学、进阶数学、物理、经济以及 SAT Math 的线上辅导。",
        "我并不是职业教师。我的优势更多来自于自己刚刚经历过这些课程和考试，因此对现在的课程内容、复习过程、考试压力，以及学生容易卡住的地方仍有非常直接的认识。",
      ],
      credentials: "A Level 四门 A* · SAT Math 首考 800/800 · GCSE 八门 9 分",
      cta: "联系我",
      imageAlt: "William Parsons 的肖像照片",
    },
    languages: {
      label: "语言：英语；可使用普通话进行日常沟通和辅助解释。",
      note: "课程通常会以英语进行——这也更接近英国学校和考试的实际环境。如果有概念需要进一步解释，或家长更方便使用中文沟通，我也可以使用普通话辅助，但我并不把自己定位为完全双语的学术导师。",
    },
    why: {
      heading: "我能提供什么",
      paragraphs: [
        "我自己才刚刚结束英国的中学学习，所以我能提供的帮助与经验丰富的职业教师并不完全相同。",
        "我还很清楚地记得第一次接触这些内容时哪些地方最难理解，也记得从“课堂上听懂”到“能够在考试中独立解决陌生题目”之间存在多大的差别。",
        "我熟悉最近的课程、考试题型、复习方式以及备考时容易浪费时间的地方。我希望自己可以成为学校课堂之外的一个补充：帮助学生把没有真正想明白的地方找出来，再一步一步解决。",
        "我并不是持证教师，也不希望把自己包装成职业教育专家。对一些学生而言，我的价值恰恰在于，我只是比他们早几年经历了同样的学习和考试过程。",
      ],
    },
    academic: {
      heading: "学习经历",
      intro: "以下主要列出的是我自己近期参加过的英国考试，因此也是我最熟悉的课程体系。",
      rows: [
        {
          title: "A Level — 伊顿公学，2026",
          paragraphs: [
            [
              { text: "数学 Mathematics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "进阶数学 Further Mathematics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "物理 Physics — " },
              { text: "A*", strong: true },
            ],
            [
              { text: "经济 Economics — " },
              { text: "A*", strong: true },
            ],
          ],
        },
        {
          title: "SAT",
          paragraphs: [
            [
              { text: "SAT Math — " },
              { text: "800/800，首次参加考试", strong: true },
            ],
          ],
        },
        {
          title: "GCSE",
          paragraphs: [
            [{ text: "8 门 9 分，2 门 8 分", strong: true }],
            "其中包括：",
            [
              { text: "数学 — " },
              { text: "9", strong: true },
            ],
            [
              { text: "物理 — " },
              { text: "9", strong: true },
            ],
          ],
        },
        {
          title: "剑桥大学经济学申请经历",
          paragraphs: [
            "我曾申请剑桥大学皇后学院（Queens' College, Cambridge）经济学专业。在该学院申请者中，我的 TMUA 成绩位于最高 20% 区间（highest quintile），平均面试成绩位于第二高 20% 区间。之后，我的申请进入了剑桥 Winter Pool（冬季调剂池）。",
          ],
        },
      ],
      note: "我把这段经历列在这里，是因为它让我对英国大学经济学申请中的入学测试与面试有直接体验，并不代表我提供大学申请顾问服务。",
    },
    subjects: {
      heading: "我主要辅导的课程",
      intro: "我最熟悉的是自己刚刚完成的考试局和课程，但很多核心内容也与其他英国考试局高度重合。",
      items: [
        {
          name: "A Level 数学",
          result: "OCR A · A*",
          description: "可以针对具体薄弱章节、较难的综合题、解题速度、考试技巧以及经常丢分的环节进行练习。",
        },
        {
          name: "A Level 进阶数学",
          result: "OCR A · A*",
          description: "比较适合已经掌握基础方法，但在陌生题、多步骤推理或较复杂问题上容易卡住的学生。",
        },
        {
          name: "A Level 物理",
          result: "Eduqas · A*",
          description: "我会比较重视概念本身和数学推导，而不只是记公式，希望学生理解为什么一个关系成立，再去处理考试题。",
        },
        {
          name: "A Level 经济",
          result: "Edexcel A · A*",
          description: "可以帮助学生梳理经济逻辑、因果链、图表、应用、评价以及 Essay 结构，尤其关注如何把“有想法”转化成真正能够得分的答案。",
        },
        {
          name: "GCSE 数学",
          result: "Grade 9",
          description: "可以从补足基础开始，也可以帮助已经成绩不错的学生进一步冲击 8–9 分。",
        },
        {
          name: "SAT Math",
          result: "800/800 · 首考",
          description: "尤其适合在英国或国际学校就读、数学基础不错，但对 Digital SAT 的题型、时间安排或答题策略不熟悉的学生。",
        },
      ],
      note: "如果您不确定孩子目前学习的是哪个考试局（Exam Board），或者不知道我是否适合他的课程，也没有关系。可以先把课程名称、最近的一份试卷或正在学习的内容告诉我，我会坦率地说明哪些方面我可以帮助，哪些方面可能更适合找其他老师。",
    },
    tutoring: {
      heading: "我的辅导方式",
      paragraphs: [
        "我不会要求每个学生都按照同一套完整课程从头走到尾。学校已经在提供课程，我更希望找到这个学生此刻真正需要帮助的地方。",
        "所以在课上，我会问很多问题。我可能会让学生解释为什么选择某一步、某个公式为什么可以使用、如果条件发生变化答案会怎样改变，或者他们如何自己检查一个答案是否合理。",
        "这样做的目的并不是故意增加难度，而是判断学生到底是“真正理解了”，还是只是记住了一种熟悉题型的做法。",
        "这和苏格拉底式的提问有一些相似：通过不断追问，找到思维真正断开的那个位置。一旦找到，往往比单纯再讲一遍整个章节有效得多。",
        "因此，每次课可能很不一样。有时需要从最基础的概念重新建立理解；有时可以直接集中做高难度考试题；临近考试时，也可能主要处理时间分配、答题技巧和反复出现的失分问题。",
        "如果有必要，我也会在课后给学生一些有针对性的题目或材料，但不会为了“布置作业”而布置大量练习。",
      ],
      betweenHeading: "课外沟通",
      betweenParagraphs: [
        "我也不希望辅导只存在于每周固定的一小时里。如果学生在两次课之间遇到一个简短的问题，可以发给我；很多时候，一个及时的小提示就可以避免一个问题拖上一整周。",
        "如果家长希望了解整体进度，我也愿意保持适当沟通，尤其是在考试前、学校反馈发生变化，或者学习重点需要调整的时候。",
        "当然，这并不代表 24 小时即时回复，而是希望学生遇到问题时可以比较自然地寻求帮助。",
      ],
      parentNote: "对未成年学生，我也很欢迎家长参与最初目标的沟通，并在之后需要时了解整体学习情况；但具体学习过程仍会尽量让学生自己承担责任、建立独立性。",
    },
    about: {
      heading: "关于我",
      paragraphs: [
        "在学校课程之外，我最感兴趣的领域大多与经济、数学、金融、科技以及自己动手做项目有关。",
        "我曾在经济与金融相关机构进行工作体验，也自己开发过 TreeNav——一个为户外景点提供地图、路线和内容介绍的数字平台。",
        "间隔年期间，我会继续这些兴趣、准备大学申请，并在条件允许时旅行和接触不同的环境。做辅导对我来说也很自然：既可以继续接触我真正喜欢的学科，也可以把自己不久前才获得的学习经验真正用到别人身上。",
      ],
    },
    contact: {
      heading: "联系我",
      paragraphs: [
        "如果您觉得这种辅导方式可能适合您的孩子，可以先联系我简单聊一聊。您不需要一开始就决定是否长期上课。",
        "我更希望先了解学生目前在学什么、哪里比较困难、学校最近在做什么，以及他自己希望得到什么帮助，再判断我是否真的适合。",
      ],
      labels: {
        name: "姓名",
        email: "电子邮箱",
        student: "简单介绍一下学生",
      },
      placeholder: "年级、科目，以及希望获得哪些帮助",
      submit: "发送消息",
      sending: "正在发送…",
      successTitle: "感谢您的联系。",
      successBody: "留言已发送至 william1.parsons@outlook.com，我会尽快回复。",
      deliveryNote: "点击“发送消息”后，表单内容会直接发送到我的邮箱。您也可以直接发送电子邮件至",
      deliveryError: "表单暂时无法发送消息。您可以改为直接发送电子邮件。",
      emailAddress: "william1.parsons@outlook.com",
      wechat: "微信：wxid_755zrxdq19u612",
      sendAnother: "发送另一条消息",
      fees: "费用可以在了解科目、学习阶段和具体需求后再沟通。如果费用会成为持续辅导的实际困难，也可以私下和我说明，我会在条件允许的情况下尽量灵活处理。",
      referral: "如果您身边也有正在学习这些课程、可能需要帮助的学生，也欢迎把这个页面转发给他们。",
    },
    footer: { backToTop: "返回顶部" },
    sectionOrder: ["why", "academic", "subjects", "tutoring", "about", "contact"],
  },
};

function getInitialLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const queryLanguage = new URLSearchParams(window.location.search).get("lang");
  if (queryLanguage === "zh" || queryLanguage === "en") return queryLanguage;
  return window.localStorage.getItem("william-language") === "zh" ? "zh" : "en";
}

function renderParagraph(paragraph: Paragraph): ReactNode {
  if (typeof paragraph === "string") return paragraph;
  return paragraph.map((part, index) =>
    part.strong ? <strong key={`${part.text}-${index}`}>{part.text}</strong> : part.text,
  );
}

function SideSwitch({ language }: { language: Language }) {
  const [location] = useLocation();
  const onResources = location.startsWith("/resources");
  return (
    <nav className="side-switch" aria-label="Site sections">
      <Link href="/" className={onResources ? "" : "active"} data-testid="link-side-profile">
        {language === "zh" ? "简介" : "Profile"}
      </Link>
      <Link href="/resources" className={onResources ? "active" : ""} data-testid="link-side-resources">
        {language === "zh" ? "学习资源" : "Resources"}
      </Link>
    </nav>
  );
}

function Header({
  language,
  text,
  onLanguageChange,
}: {
  language: Language;
  text: PageContent;
  onLanguageChange: (language: Language) => void;
}) {
  const [location] = useLocation();
  const onResources = location.startsWith("/resources");
  return (
    <header className="site-header">
      <div className="page-width header-inner with-switch">
        <SideSwitch language={language} />
        {onResources ? null : (
        <div className="header-tools">
          <nav className="site-nav" aria-label={text.nav.pageNavigation}>
            <a href="#about" data-testid="link-nav-about">
              {text.nav.about}
            </a>
            <span aria-hidden="true">·</span>
            <a href="#subjects" data-testid="link-nav-subjects">
              {text.nav.subjects}
            </a>
            <span aria-hidden="true">·</span>
            <a href="#contact" data-testid="link-nav-contact">
              {text.nav.contact}
            </a>
          </nav>
          <div className="language-toggle" aria-label={text.languageLabel}>
            <button
              className={`language-button ${language === "en" ? "active" : ""}`}
              type="button"
              aria-pressed={language === "en"}
              onClick={() => onLanguageChange("en")}
              data-testid="button-language-en"
            >
              {text.languageOptions.en}
            </button>
            <span className="language-divider" aria-hidden="true">
              ·
            </span>
            <button
              className={`language-button ${language === "zh" ? "active" : ""}`}
              type="button"
              aria-pressed={language === "zh"}
              onClick={() => onLanguageChange("zh")}
              data-testid="button-language-zh"
            >
              {text.languageOptions.zh}
            </button>
          </div>
        </div>
        )}
      </div>
    </header>
  );
}

function Hero({ text }: { text: PageContent }) {
  return (
    <section className="hero" id="top" aria-labelledby="page-title">
      <img
        className="portrait-placeholder"
        src={`${import.meta.env.BASE_URL}william-parsons-profile.jpg`}
        alt={text.hero.imageAlt}
        data-testid="img-profile"
      />
      <p className="eyebrow">{text.hero.eyebrow}</p>
      <h1 id="page-title" data-testid="text-name">
        {text.name}
      </h1>
      <p className="background-line">{text.hero.backgroundLine}</p>
      <p className="hero-subtitle">{text.hero.subtitle}</p>
      <div className="hero-introduction">
        {text.hero.introduction.map((paragraph, index) => (
          <p key={`intro-${index}`}>{renderParagraph(paragraph)}</p>
        ))}
      </div>
      <p className="evidence-line">{text.hero.credentials}</p>
      <p className="language-note">
        <strong>{text.languages.label}</strong> {text.languages.note}
      </p>
      <a className="text-link" href="#contact" data-testid="link-hero-contact">
        {text.hero.cta} <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}

function SectionHeading({ children }: { children: string }) {
  return <h2 className="section-heading">{children}</h2>;
}

function Prose({ paragraphs }: { paragraphs: Paragraph[] }) {
  return (
    <div className="prose">
      {paragraphs.map((paragraph, index) => (
        <p key={`paragraph-${index}`}>{renderParagraph(paragraph)}</p>
      ))}
    </div>
  );
}

function WhyITutor({ text }: { text: PageContent["why"] }) {
  return (
    <section className="content-section" id="about" aria-labelledby="why-title">
      <SectionHeading>{text.heading}</SectionHeading>
      <div id="why-title">
        <Prose paragraphs={text.paragraphs} />
      </div>
    </section>
  );
}

function AcademicBackground({ text }: { text: PageContent["academic"] }) {
  return (
    <section className="content-section" id="academic-background" aria-labelledby="academic-title">
      <SectionHeading>{text.heading}</SectionHeading>
      {text.intro ? <p className="academic-intro">{text.intro}</p> : null}
      <div className="academic-list" id="academic-title">
        {text.rows.map((row) => (
          <article className="academic-row" key={row.title}>
            <h3>{row.title}</h3>
            <div>
              {row.paragraphs.map((paragraph, index) => (
                <p key={`${row.title}-${index}`}>{renderParagraph(paragraph)}</p>
              ))}
            </div>
          </article>
        ))}
      </div>
      {text.note ? <p className="note">{text.note}</p> : null}
    </section>
  );
}

function Subjects({ text }: { text: PageContent["subjects"] }) {
  return (
    <section className="content-section" id="subjects" aria-labelledby="subjects-title">
      <SectionHeading>{text.heading}</SectionHeading>
      {text.intro ? <p className="academic-intro">{text.intro}</p> : null}
      <div className="subject-list" id="subjects-title">
        {text.items.map((subject) => (
          <article className="subject-row" key={subject.name}>
            <h3>{subject.name}</h3>
            <p className="subject-result">
              <strong>{subject.result}</strong>
            </p>
            <p>{subject.description}</p>
          </article>
        ))}
      </div>
      <p className="note">{text.note}</p>
    </section>
  );
}

function HowITutor({ text }: { text: PageContent["tutoring"] }) {
  return (
    <section className="content-section" id="how-i-tutor" aria-labelledby="tutor-title">
      <SectionHeading>{text.heading}</SectionHeading>
      <div id="tutor-title">
        <Prose paragraphs={text.paragraphs} />
        <h3 className="subheading">{text.betweenHeading}</h3>
        <Prose paragraphs={text.betweenParagraphs} />
        {text.parentNote ? <p className="note">{text.parentNote}</p> : null}
      </div>
    </section>
  );
}

function AboutMe({ text }: { text: PageContent["about"] }) {
  return (
    <section className="content-section" id="about-me" aria-labelledby="about-me-title">
      <SectionHeading>{text.heading}</SectionHeading>
      <div id="about-me-title">
        <Prose paragraphs={text.paragraphs} />
      </div>
    </section>
  );
}

function Contact({
  text,
  language,
}: {
  text: PageContent["contact"];
  language: Language;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await submitContactMessage({
          name: String(formData.get("name") ?? ""),
          email: String(formData.get("email") ?? ""),
          studentDetails: String(formData.get("student-details") ?? ""),
          language,
      });
      setSubmitted(true);
    } catch {
      setErrorMessage(text.deliveryError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="content-section contact-section" id="contact" aria-labelledby="contact-title">
      <SectionHeading>{text.heading}</SectionHeading>
      <div id="contact-title">
        <Prose paragraphs={text.paragraphs} />
      </div>
      {submitted ? (
        <div className="success-message" role="status" data-testid="status-contact-success">
          <strong>{text.successTitle}</strong>
          <p>{text.successBody}</p>
          <button
            className="text-button"
            type="button"
            onClick={() => setSubmitted(false)}
            data-testid="button-send-another"
          >
            {text.sendAnother}
          </button>
        </div>
      ) : (
        <form className="contact-form" onSubmit={handleSubmit} data-testid="form-contact">
          <div className="form-field">
            <label htmlFor="name">{text.labels.name}</label>
            <input id="name" name="name" required data-testid="input-name" />
          </div>
          <div className="form-field">
            <label htmlFor="email">{text.labels.email}</label>
            <input id="email" name="email" type="email" required data-testid="input-email" />
          </div>
          <div className="form-field">
            <label htmlFor="student-details">{text.labels.student}</label>
            <textarea
              id="student-details"
              name="student-details"
              rows={5}
              placeholder={text.placeholder}
              required
              data-testid="textarea-student-details"
            />
          </div>
          {errorMessage ? (
            <p className="form-error" role="alert">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="text-button submit-button"
            type="submit"
            disabled={isSubmitting}
            data-testid="button-submit-contact"
          >
            {isSubmitting ? text.sending : text.submit}{" "}
            <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
      <div className="contact-details">
        <p className="note">
          {text.deliveryNote}{" "}
          <a className="text-link" href={`mailto:${text.emailAddress}`}>
            {text.emailAddress}
          </a>
          .
        </p>
        {text.wechat ? <p className="note">{text.wechat}</p> : null}
        <p className="note">{text.fees}</p>
        <p className="note">{text.referral}</p>
      </div>
    </section>
  );
}

function App() {
  const [language, setLanguage] = useState<Language>(getInitialLanguage);
  const text = useMemo(() => content[language], [language]);
  const [location] = useLocation();
  const onResources = location.startsWith("/resources");

  useEffect(() => {
    window.localStorage.setItem("william-language", language);
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    if (!onResources) document.title = text.metaTitle;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", text.metaDescription);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", text.metaTitle);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", text.metaDescription);
    document
      .querySelector('meta[name="twitter:title"]')
      ?.setAttribute("content", text.metaTitle);
    document
      .querySelector('meta[name="twitter:description"]')
      ?.setAttribute("content", text.metaDescription);
    document
      .querySelector('meta[property="og:locale"]')
      ?.setAttribute("content", language === "zh" ? "zh_CN" : "en_GB");
  }, [language, onResources, text.metaDescription, text.metaTitle]);

  function handleLanguageChange(nextLanguage: Language) {
    if (nextLanguage === language) return;
    const currentScroll = window.scrollY;
    setLanguage(nextLanguage);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", nextLanguage);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    window.requestAnimationFrame(() => window.scrollTo(0, currentScroll));
  }

  const sections: Record<SectionKey, ReactNode> = {
    why: <WhyITutor text={text.why} />,
    academic: <AcademicBackground text={text.academic} />,
    subjects: <Subjects text={text.subjects} />,
    tutoring: <HowITutor text={text.tutoring} />,
    about: <AboutMe text={text.about} />,
    contact: <Contact text={text.contact} language={language} />,
  };

  return (
    <div className={`site-shell ${language === "zh" ? "language-zh" : ""}`}>
      <Header language={language} text={text} onLanguageChange={handleLanguageChange} />
      <main className="page-width">
        <Switch>
          <Route path="/resources" component={ResourcesHome} />
          <Route path="/resources/:level" component={LevelPage} />
          <Route>
            <Hero text={text} />
            {text.sectionOrder.map((section) => (
              <div key={section}>{sections[section]}</div>
            ))}
          </Route>
        </Switch>
      </main>
      <footer className="site-footer">
        <div className="page-width">
          <span>{text.name}</span>
          <a href="#top" data-testid="link-back-to-top">
            {text.footer.backToTop} ↑
          </a>
        </div>
      </footer>
    </div>
  );
}

function AppWithRouter() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <Router base={base}>
      <App />
    </Router>
  );
}

export default AppWithRouter;