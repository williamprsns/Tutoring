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
      "Online maths and science tutoring from 11+ and Common Entrance to GCSE, A-Level, SAT and TMUA, with games built around each student and free study resources.",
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
      subtitle: "Maths & science tutoring, from 11+ to A-Level",
      introduction: [
        "I left Eton College in 2026 and I'm taking a gap year, building AI platforms as a freelancer. I tutor maths and science online, from 11+ and Common Entrance up to A-Level, the SAT and the TMUA.",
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
        "I only finished school in June 2026, so I still remember these exams from the inside: the topic that took three attempts to click, the revision that turned out to be a wasted evening, and the odd gap between understanding something in class and answering it against the clock.",
        "I'm not a qualified teacher, and I won't pretend to be one. I'm someone a few years further along the same path who still finds these subjects fascinating, and I'd like my students to find them fascinating too.",
        "Grades matter, of course. But I'd rather a student finished with me wanting to carry on with the subject than merely relieved it's over. In my experience the grades tend to follow the wanting, not the other way round.",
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
        "I don't follow a pre-written programme. Every student gets stuck somewhere different, so my first job is to find out where, and the plan changes as they do.",
        "With older students, most of a lesson is questions. Why did you take that step? What are you assuming? What happens if this number changes? How would you know if your answer were wrong? It's a Socratic habit, and it's the quickest way I know to tell whether someone understands an idea or has only learnt the routine for a familiar question.",
        "Younger students are different. A ten-year-old often has no reason yet to care about fractions, and stuffing them with practice questions before they have one rarely works. So I start with the student: what they love and what they do when nobody's making them work. Then I look for the maths and science hiding inside it, with small rewards along the way and plenty of questions worth arguing about. Once the curiosity is there, the concepts and the practice go in far more easily.",
        "Games are a big part of this. My work at the moment is building AI platforms, and I built my own app, TreeNav, before that, so I can turn a lesson into a small game quite quickly. The student designs it with me. If they love football, the questions might become penalties; if they love space, each right answer might fuel a rocket. Underneath, they're exam-style questions, and once they're comfortable we take the same skills on to real past papers.",
        "Near an exam the emphasis shifts to timing, technique, and the mistakes that keep coming back.",
      ],
      betweenHeading: "Between lessons",
      betweenParagraphs: [
        "I'd like to be more than an hour a week. I try to get to know my students properly, and they're welcome to message me whenever they're stuck or want something more to practise. I'll reply as quickly as I can, and if the right resource doesn't exist, I'll find it or make it.",
        "Every topic has a page in my free study resources, with the notes, papers and simulations I'd point a student to. Any game we build together goes there too, so they can play it in their own time (and, ideally, forget it was ever homework).",
        "I'm happy to keep parents in the loop as well, so we both know how things are going at school and what needs attention next.",
      ],
    },
    about: {
      heading: "A little about me",
      paragraphs: [
        "These days I work for myself, building AI platforms for clients. Before that I built TreeNav, a digital guide and map for outdoor visitor attractions, and I've made a fair few smaller platforms since, from a behavioural economics laboratory to a model of how many fish you'll catch.",
        "Outside work I read philosophy and economics, play the piano, and run rather further than is strictly sensible. I've also done work experience in economics and finance, and this year I'm applying to university and travelling where I can.",
        "Tutoring sits happily in the middle of all that. It keeps me close to subjects I love, and the games give me an excuse to build something new with every student.",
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
      "提供从 11+、Common Entrance 到 GCSE、A Level、SAT 和 TMUA 的数学与科学线上辅导，并为每位学生设计学习游戏、提供免费学习资源。",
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
      subtitle: "数学与科学辅导，从 11+ 到 A Level",
      introduction: [
        "我于2026年从英国伊顿公学（Eton College）毕业，目前处于间隔年，以自由职业者身份开发 AI 平台。我提供数学和科学的线上辅导，从 11+ 和 Common Entrance 一直到 A Level、SAT 和 TMUA。",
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
        "我2026年6月才刚刚中学毕业，所以对这些考试仍然记忆犹新：哪个知识点要学三遍才真正明白，哪种复习方法其实是浪费时间，以及“课堂上听懂”和“考试时在时间压力下做对”之间那段奇怪的距离。",
        "我不是持证教师，也不会假装是。我只是比学生早几年走过同一条路，而且至今仍然觉得这些学科非常有意思。我希望我的学生也能有同样的感受。",
        "成绩当然重要。但我更希望学生在结束辅导时，是想继续学下去，而不只是松了一口气。在我看来，成绩往往会跟着兴趣而来，而不是反过来。",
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
          name: "11+ 与 13+ 数学和科学",
          result: "ISEB Pre-Test · Common Entrance",
          description: "适合年龄较小的学生，包括目标为伊顿等学校的学生：通过游戏、谜题和他们自己的兴趣来学习 Pre-Test 和 Common Entrance 的内容。",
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
          result: "剑桥皇后学院申请者最高 20%",
          description: "Paper 2 的速度、逻辑与证明，以及真正帮到我的备考资源，适合申请剑桥、LSE、帝国理工等大学的学生。",
        },
      ],
      note: "如果您不确定孩子目前学习的是哪个考试局（Exam Board），或者不知道我是否适合他的课程，也没有关系。可以先把课程名称、最近的一份试卷或正在学习的内容告诉我，我会坦率地说明哪些方面我可以帮助，哪些方面可能更适合找其他老师。",
    },
    tutoring: {
      heading: "我的辅导方式",
      paragraphs: [
        "我不会让每个学生都走同一套预先写好的课程。每个学生卡住的地方都不一样，所以我首先要找到问题在哪里，之后的计划也会随着学生的进步而调整。",
        "对于年龄较大的学生，课上大部分时间是提问：为什么走这一步？你在假设什么？如果这个数字变了会怎样？你怎么知道自己的答案是不是错了？这是一种苏格拉底式的习惯，也是我所知道的、判断学生是真正理解了一个概念，还是只记住了某类题目做法的最快方法。",
        "年龄较小的学生则不一样。一个十岁的孩子往往还没有理由去在乎分数，在他找到理由之前就塞给他大量练习题，通常效果不好。所以我会先了解学生本人：他喜欢什么，没人逼他学习的时候他会做什么。然后我会在这些兴趣里寻找藏在其中的数学和科学，配合一些小小的奖励，以及很多值得讨论的问题。一旦好奇心被激发出来，概念和练习都会容易吸收得多。",
        "游戏是其中很重要的一部分。我目前的工作是开发 AI 平台，之前也自己开发过 TreeNav 这个应用，所以我可以比较快地把一节课的内容变成一个小游戏。游戏由学生和我一起设计：如果他喜欢足球，题目可能变成点球；如果他喜欢太空，每答对一题也许就能为火箭加一次燃料。游戏背后其实都是考试风格的题目，等学生熟悉之后，我们再把同样的能力用到真正的历年真题上。",
        "临近考试时，重点会转向时间分配、答题技巧，以及那些反复出现的错误。",
      ],
      betweenHeading: "课外沟通",
      betweenParagraphs: [
        "我不希望辅导只是每周的一个小时。我会努力真正了解每一位学生，学生遇到问题，或者想多做一些练习时，随时都可以给我发消息。我会尽快回复；如果找不到合适的资料，我会去找，或者自己做一份。",
        "我的免费学习资源页面按知识点整理了我会推荐的笔记、真题和模拟实验。我们一起做的游戏也会放在那里，学生可以在课外自己玩（最好玩到忘了这其实是作业）。",
        "我也很乐意与家长保持沟通，让我们都了解学生在学校的情况，以及接下来需要注意什么。",
      ],
      parentNote: "对未成年学生，我也很欢迎家长参与最初目标的沟通，并在之后需要时了解整体学习情况；但具体学习过程仍会尽量让学生自己承担责任、建立独立性。",
    },
    about: {
      heading: "关于我",
      paragraphs: [
        "我现在是自由职业者，为客户开发 AI 平台。在此之前，我开发了 TreeNav，一个为户外景点提供数字导览和地图的平台；之后也做过不少小型平台，从行为经济学实验室，到预测钓鱼能钓到多少鱼的模型。",
        "工作之外，我读哲学和经济学，弹钢琴，也会跑一些远得有点不太理智的长跑。我曾在经济和金融领域做过工作体验，今年我正在申请大学，并在条件允许时旅行。",
        "辅导正好处在这一切的中间：它让我继续接触自己热爱的学科，而那些游戏也让我有理由和每一位学生一起做出新的东西。",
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