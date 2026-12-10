import { type FormEvent, type ReactNode, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { submitContactMessage } from "@workspace/api-client-react";
import { Link, Route, Router, Switch, useLocation } from "wouter";
import { LevelPage, NavTracker, ResourcesHome } from "@/pages/ResourcesPages";

// The signed-in portal loads only when someone opens /portal, so the public pages stay light.
const PortalApp = lazy(() => import("@/portal/PortalApp").then((m) => ({ default: m.PortalApp })));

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
    metaTitle: "William Parsons | Online Tutoring from 11+ to A-Level, SAT & TMUA",
    metaDescription:
      "Online tutoring in maths, physics and economics, from 11+ and Common Entrance to GCSE, A-Level, SAT and TMUA, with free study resources and learning games built around each student.",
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
      subtitle: "Maths, Physics & Economics tutoring, from 11+ to A-Level",
      introduction: [
        "I left Eton College in 2026 and am taking a gap year. I offer online tutoring in maths, the sciences and economics for students preparing for the 11+, Common Entrance, GCSE and A-Level, as well as the SAT and TMUA.",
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
        "I finished school in June 2026, so I know the current exams and specifications well. I remember which topics students tend to find hardest, which revision methods actually help, and how different it is to understand something in class compared with answering an unfamiliar question under exam conditions.",
        "I'm not a qualified teacher. What I can offer is recent first-hand experience of the same path, along with a genuine enthusiasm for these subjects that I hope to pass on.",
        "Good results matter, and I take them seriously. I've also found that students who enjoy a subject and understand why it matters tend to work harder and achieve more, so building that interest is a central part of how I tutor.",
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
          name: "11+ and 13+ Maths & Science",
          result: "ISEB Pre-Test · Common Entrance",
          description:
            "For younger students, including those aiming for schools like Eton: the Pre-Test and Common Entrance syllabus, taught through games, puzzles and their own interests.",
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
        {
          name: "TMUA",
          result: "Top quintile at Queens', Cambridge",
          description:
            "Speed, logic and proof for Paper 2, and the resources that actually helped me, for Cambridge, LSE, Imperial and other applicants.",
        },
      ],
      note: "These are the specifications I studied myself. I'm happy to discuss closely related exam boards where the underlying content overlaps, but will always be clear about where I have direct experience.",
    },
    tutoring: {
      heading: "How I tutor",
      paragraphs: [
        "I don't follow a fixed programme. Each student finds different things difficult, so I start by working out where they are, and adapt the plan as they progress.",
        "For older students, I teach largely through questions: asking them to explain each step, the assumptions they're making, and how they would check their answer. This Socratic approach quickly shows whether a student truly understands an idea or has only memorised a method for a familiar question.",
        "For younger students, I begin by building their interest in the subject. Many haven't yet discovered why maths or science is worth learning, and practice questions alone rarely change that. I take time to get to know each student, link topics to what they already enjoy, and use small rewards, puzzles and games to make learning engaging. Once that interest is in place, new concepts and regular practice become much easier.",
        "Games are a particular part of my approach. Alongside tutoring, I build software and AI tools, so I can create a short learning game around what we've covered in a lesson. The student helps design it around their own interests, while the questions inside are exam-style. Once they're confident, we move on to real past papers.",
        "As exams approach, the focus shifts to timing, exam technique and the mistakes that tend to recur.",
      ],
      betweenHeading: "Between lessons",
      betweenParagraphs: [
        "I aim to build a close working relationship with each student that extends beyond the weekly lesson. Students are welcome to message me whenever they're stuck or would like more practice, and I'll reply as soon as I can, pointing them to the right resources or preparing new ones where needed.",
        "My free study resources section is organised by level and topic, with recommended notes, past papers and interactive simulations. Any games we build together are added there too, so students can practise in their own time.",
        "I'm also happy to keep parents regularly updated on progress, and on what we'll be focusing on next.",
      ],
    },
    about: {
      heading: "A little about me",
      paragraphs: [
        "Alongside tutoring, I work as a self-employed developer building AI platforms for clients. I previously founded TreeNav, a digital guide and mapping platform for outdoor visitor attractions, and have built several other web platforms, including a behavioural economics research tool.",
        "I've also completed work experience in economics and finance. During my gap year I'm applying to university and travelling where possible.",
        "Tutoring brings these interests together: it lets me keep working with subjects I enjoy, and to use what I've learnt about building software to make learning more engaging for my students.",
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
    metaTitle: "William Parsons｜从 11+ 到 A Level、SAT 与 TMUA 的线上辅导",
    metaDescription:
      "提供从 11+、Common Entrance 到 GCSE、A Level、SAT 和 TMUA 的数学、物理和经济线上辅导，并为每位学生设计学习游戏、提供免费学习资源。",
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
      subtitle: "数学、物理与经济辅导，从 11+ 到 A Level",
      introduction: [
        "我于2026年从英国伊顿公学（Eton College）毕业，目前处于间隔年。我为准备 11+、Common Entrance、GCSE 和 A Level，以及 SAT 和 TMUA 的学生提供数学、科学和经济的线上辅导。",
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
      heading: "我为什么做辅导",
      paragraphs: [
        "我于2026年6月中学毕业，因此对现行的考试和课程大纲非常熟悉。我清楚学生通常觉得哪些知识点最难、哪些复习方法真正有效，也明白“课堂上听懂”与“在考试中独立解答陌生题目”之间的差别。",
        "我不是持证教师。我能提供的，是自己刚刚走过同样学习道路的亲身经验，以及对这些学科真诚的热爱；我也希望把这份热爱传递给学生。",
        "好成绩很重要，我也非常重视。同时我发现，当学生真正喜欢一门学科、明白学习它的意义时，往往会更加投入，取得更好的成绩。因此，培养学习兴趣是我辅导中的核心部分。",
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
            "我曾申请剑桥大学皇后学院（Queens' College, Cambridge）经济学专业。在该学院申请者中，我的 TMUA 成绩位列前 20%，平均面试成绩位列前 20%–40%。之后，我的申请进入了剑桥 Winter Pool（冬季调剂池）。",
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
          name: "11+ 与 13+ 数学和科学",
          result: "ISEB Pre-Test · Common Entrance",
          description: "适合年龄较小的学生，包括以伊顿等学校为目标的学生：结合游戏、谜题和学生自己的兴趣，学习 Pre-Test 和 Common Entrance 的考试内容。",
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
        {
          name: "TMUA",
          result: "剑桥皇后学院申请者前 20%",
          description: "Paper 2 的速度、逻辑与证明，以及真正帮到我的备考资源，适合申请剑桥、LSE、帝国理工等大学的学生。",
        },
      ],
      note: "如果您不确定孩子目前学习的是哪个考试局（Exam Board），或者不知道我是否适合他的课程，也没有关系。可以先把课程名称、最近的一份试卷或正在学习的内容告诉我，我会坦率地说明哪些方面我可以帮助，哪些方面可能更适合找其他老师。",
    },
    tutoring: {
      heading: "我的辅导方式",
      paragraphs: [
        "我不采用固定的课程安排。每个学生的难点都不同，所以我会先了解学生目前的水平，再根据他的进步不断调整计划。",
        "对于年龄较大的学生，我主要通过提问来教学：请他们解释每一步的理由、所做的假设，以及如何检验答案。这种苏格拉底式的方法能很快看出学生是真正理解了概念，还是只记住了某类熟悉题目的做法。",
        "对于年龄较小的学生，我会先培养他们对学科的兴趣。很多孩子还没有意识到数学和科学为什么值得学习，而单靠练习题很难改变这一点。我会花时间了解每一位学生，把知识点和他们已经喜欢的事物联系起来，并通过小奖励、谜题和游戏让学习变得有趣。兴趣建立起来之后，新的概念和日常练习都会容易得多。",
        "游戏是我教学方法中很有特色的一部分。除了辅导，我也开发软件和 AI 工具，因此可以围绕课上内容制作简短的学习游戏。学生会根据自己的兴趣参与设计，而游戏中的题目都采用考试题型。等学生有了信心，我们再过渡到真正的历年真题。",
        "临近考试时，重点会转向时间分配、答题技巧，以及经常重复出现的错误。",
      ],
      betweenHeading: "课外沟通",
      betweenParagraphs: [
        "我希望和每位学生建立紧密的联系，而不只是每周见面上一次课。学生遇到问题或希望多做练习时，随时可以给我发消息。我会尽快回复，为他们推荐合适的资料，必要时也会专门准备新的练习。",
        "我的免费学习资源页面按阶段和知识点整理，包括推荐的笔记、历年真题和互动模拟实验。我们一起制作的游戏也会放在那里，方便学生课后自主练习。",
        "我也很乐意定期向家长反馈学习进展，以及接下来的学习重点。",
      ],
      parentNote: "对未成年学生，我也很欢迎家长参与最初目标的沟通，并在之后需要时了解整体学习情况；但具体学习过程仍会尽量让学生自己承担责任、建立独立性。",
    },
    about: {
      heading: "关于我",
      paragraphs: [
        "除了辅导，我也以自由职业者身份为客户开发 AI 平台。我曾创办 TreeNav，一个为户外景点提供数字导览和地图的平台，也开发过其他几个网络平台，包括一个行为经济学研究工具。",
        "我也曾在经济和金融领域的机构参加工作实习。间隔年期间，我正在申请大学，并在条件允许时去不同的地方旅行。",
        "辅导把这些兴趣结合在了一起：它让我继续接触自己喜欢的学科，也让我能用开发软件的经验，让学生的学习变得更有趣。",
      ],
    },
    contact: {
      heading: "联系我",
      paragraphs: [
        "如果您觉得这种辅导方式可能适合您的孩子，可以先联系我简单聊一聊。您不需要一开始就决定是否长期上课。",
        "我更希望先了解学生目前在学什么、哪里比较困难、学校最近在做什么，以及学生自己希望得到什么帮助，再判断我是否真的适合。",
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
          <Link href="/portal" data-testid="link-portal">{language === "zh" ? "学生登录" : "Pupil login"}</Link>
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
      <Switch>
        <Route path="/portal" nest>
          <Suspense fallback={null}><PortalApp /></Suspense>
        </Route>
        <Route>
          <NavTracker />
          <App />
        </Route>
      </Switch>
    </Router>
  );
}

export default AppWithRouter;