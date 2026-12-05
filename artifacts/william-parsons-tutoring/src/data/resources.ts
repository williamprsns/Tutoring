// Curated study resources for tutoring.williamparsons.me/resources.
// Edit this file to add, remove or re-rank resources. Games live in games.ts.
//
// Shapes:
//   Level → subjects → { core resources, topics }
//   A topic can carry worksheet/practice links, PhET simulations and papers.
//   Papers are always direct links to the official PDF (never re-hosted).

export type ResourceKind =
  | "notes"
  | "questions"
  | "past papers"
  | "video"
  | "interactive"
  | "book"
  | "platform"
  | "official";

export type Paper = {
  label: string;
  url: string;
  /** Optional grouping inside the papers drawer, e.g. "2025" or "Mark schemes". */
  group?: string;
};

export type Resource = {
  name: string;
  url: string;
  by?: string;
  note: string;
  kind: ResourceKind;
  cost: "free" | "paid" | "freemium";
  /** Something William used heavily himself. */
  myPick?: boolean;
  /** A direct PDF for this resource (opens in a new tab). */
  pdf?: string;
  /** Individual papers (direct PDFs) for this resource. */
  papers?: Paper[];
};

export type Sim = {
  slug: string;
  title: string;
  /** One line telling the student what to try. */
  tryThis: string;
};

export type Topic = {
  name: string;
  /** What to be able to do by the end of the topic. */
  focus: string;
  links?: Resource[];
  sims?: Sim[];
  /** Extra words people might search for. */
  keywords?: string[];
};

export type Subject = {
  id: string;
  name: string;
  board?: string;
  intro: string;
  core: Resource[];
  topics: Topic[];
};

export type Panel = {
  id: string;
  title: string;
  body: string[];
  links?: Resource[];
  /** A note in William's own words, shown as a quote. */
  personal?: string;
};

export type LevelId = "11-plus" | "13-plus" | "gcse" | "a-level";

export type Level = {
  id: LevelId;
  name: string;
  tag: string;
  ages: string;
  emoji: string;
  summary: string;
  overview: string[];
  howToUse: string[];
  panels?: Panel[];
  subjects: Subject[];
};

/* Helpers ---------------------------------------------------------------- */

export const phetUrl = (slug: string) => `https://phet.colorado.edu/en/simulations/${slug}`;
export const phetEmbed = (slug: string) => `https://phet.colorado.edu/sims/html/${slug}/latest/${slug}_all.html`;
export const phetThumb = (slug: string) => `https://phet.colorado.edu/sims/html/${slug}/latest/${slug}-600.png`;

const sim = (slug: string, title: string, tryThis: string): Sim => ({ slug, title, tryThis });

const corbettPrimary = (topic: string, path: string, pdfFile: string): Resource => ({
  name: `Corbettmaths Primary: ${topic}`,
  url: `https://corbettmathsprimary.com/${path}`,
  by: "Corbettmaths",
  note: "Worksheet with answers, plus a short video on the contents page.",
  kind: "questions",
  cost: "free",
  pdf: `https://corbettmathsprimary.com/wp-content/uploads/${pdfFile}`,
});

const oak = (title: string, path: string): Resource => ({
  name: `Oak: ${title}`,
  url: `https://www.thenational.academy/pupils/programmes/${path}`,
  by: "Oak National Academy",
  note: "Video lessons, each ending in a short quiz.",
  kind: "video",
  cost: "free",
});

const saveMyExams = (path: string, note: string, myPick = false): Resource => ({
  name: "Save My Exams",
  url: `https://www.savemyexams.com/${path}`,
  note,
  kind: "notes",
  cost: "freemium",
  myPick,
});

const pmt = (path: string, note: string, myPick = false): Resource => ({
  name: "Physics & Maths Tutor",
  url: `https://www.physicsandmathstutor.com/${path}`,
  note,
  kind: "past papers",
  cost: "free",
  myPick,
});

const nrich: Resource = {
  name: "NRICH",
  url: "https://nrich.maths.org/students/primary",
  by: "University of Cambridge",
  note: "Rich problems by topic. The best free source of maths that makes you think rather than repeat.",
  kind: "questions",
  cost: "free",
};

const drFrost = (myPick = false): Resource => ({
  name: "Dr Frost Maths",
  url: "https://www.drfrost.org/students",
  note: "Free self-marking practice, videos and real past-paper questions from upper KS2 to A-Level.",
  kind: "platform",
  cost: "free",
  myPick,
});

const ukmt = (note: string, myPick = false): Resource => ({
  name: "UKMT challenge papers",
  url: "https://ukmt.org.uk/competition-papers",
  by: "UK Mathematics Trust",
  note,
  kind: "past papers",
  cost: "free",
  myPick,
});

const isaac = (path: string, note: string, myPick = false): Resource => ({
  name: "Isaac Science",
  url: `https://isaacscience.org/${path}`,
  by: "University of Cambridge",
  note,
  kind: "questions",
  cost: "free",
  myPick,
});

const madasmaths = (note: string, myPick = false): Resource => ({
  name: "MadAsMaths",
  url: "https://madasmaths.com/",
  note,
  kind: "questions",
  cost: "free",
  myPick,
});

/* Papers ------------------------------------------------------------------ */

const gov = "https://assets.publishing.service.gov.uk/media/";
const ks2Papers: Paper[] = [
  { group: "2026", label: "Paper 1: arithmetic", url: `${gov}6a0af8a5279ebb7d24f8f3b1/2026_KS2_mathematics_Paper1_arithmetic.pdf` },
  { group: "2026", label: "Paper 2: reasoning", url: `${gov}6a0af8b9229555d0fe826727/2026_KS2_mathematics_Paper2_reasoning.pdf` },
  { group: "2026", label: "Paper 3: reasoning", url: `${gov}6a0af8d3c75cc34a8ff8f3e2/2026_KS2_mathematics_Paper3_reasoning.pdf` },
  { group: "2026", label: "Mark schemes", url: `${gov}6a0af983279ebb7d24f8f3b2/2026_KS2_mathematics_mark_schemes.pdf` },
  { group: "2025", label: "Paper 1: arithmetic", url: `${gov}682dc2d8e9440506ee9538ef/2025_KS2_mathematics_Paper1_arithmetic.pdf` },
  { group: "2025", label: "Paper 2: reasoning", url: `${gov}682dc30b7fb7a7d9cd77515a/2025_KS2_mathematics_Paper2_reasoning.pdf` },
  { group: "2025", label: "Paper 3: reasoning", url: `${gov}682dc339a599d03a16bff385/2025_KS2_mathematics_Paper3_reasoning.pdf` },
  { group: "2025", label: "Mark schemes", url: `${gov}682dc3717fb7a7d9cd77515b/2025_KS2_mathematics_mark_schemes.pdf` },
  { group: "2024", label: "Paper 1: arithmetic", url: `${gov}664dc7a9bd01f5ed32794027/STA248817e_2024_ks2_mathematics_Paper1_arithmetic.pdf` },
  { group: "2024", label: "Paper 2: reasoning", url: `${gov}664dc7b6f34f9b5a56adcc33/STA248818e_2024_ks2_mathematics_Paper2_reasoning.pdf` },
  { group: "2024", label: "Paper 3: reasoning", url: `${gov}664dc7c14f29e1d07fadcc6f/STA248819e_2024_ks2_mathematics_Paper3_reasoning.pdf` },
  { group: "2024", label: "Mark schemes", url: `${gov}664dc7cdbd01f5ed3279402a/STA248820e_2024_ks2_mathematics_Mark_schemes.pdf` },
];

const ma = "https://www.m-a.org.uk/resources/";
const pmcPapers: Paper[] = [
  { group: "2022", label: "Paper", url: `${ma}Primary%20Mathematics%20Challenge%2022.pdf` },
  { group: "2022", label: "Answers and notes", url: `${ma}Answersandnotesnov22v2.pdf` },
  { group: "2021", label: "Paper", url: `${ma}PMC%20November%202021.pdf` },
  { group: "2021", label: "Answers and notes", url: `${ma}PMC%20November%202021%20Answers%20and%20Notes.pdf` },
  { group: "2020", label: "Paper", url: `${ma}PMC%20November%202020%20v6.2%20(002).pdf` },
  { group: "2020", label: "Answers and notes", url: `${ma}PMC%20November%202020%20Answers%20Notes%20v6.2.pdf` },
  { group: "2018", label: "Paper", url: `${ma}PMC%20November%202018%20v8.1.pdf` },
  { group: "2018", label: "Answers and notes", url: `${ma}Nov18%20Answers%20and%20Notes.pdf` },
  { group: "2015", label: "Paper", url: `${ma}PMC%20Nov%202015%20v10%20Final%20no%20shading.pdf` },
];

const uat = "https://uat-wp.s3.eu-west-2.amazonaws.com/wp-content/uploads/";
const tmuaYear = (year: number, p1: string, p1w: string, p2: string, p2w: string, key: string): Paper[] => [
  { group: String(year), label: "Paper 1", url: `${uat}${p1}` },
  { group: String(year), label: "Paper 1 worked answers", url: `${uat}${p1w}` },
  { group: String(year), label: "Paper 2", url: `${uat}${p2}` },
  { group: String(year), label: "Paper 2 worked answers", url: `${uat}${p2w}` },
  { group: String(year), label: "Answer key", url: `${uat}${key}` },
];
const tmuaPapers: Paper[] = [
  ...tmuaYear(2023, "2024/04/30144109/TMUA-2023-paper-1.pdf", "2024/06/04105227/TMUA-2023-paper-1-worked-answers.pdf", "2024/04/30144111/TMUA-2023-paper-2.pdf", "2024/06/04105226/TMUA-2023-paper-2-worked-answers.pdf", "2024/04/30144123/TMUA-2023-answer-keys.pdf"),
  ...tmuaYear(2022, "2024/05/07141241/TMUA-2022-paper-1.pdf", "2024/06/04105226/TMUA-2022-paper-1-worked-answers.pdf", "2024/05/07141239/TMUA-2022-paper-2.pdf", "2024/06/04105227/TMUA-2022-paper-2-worked-answers.pdf", "2024/05/07141242/TMUA-2022-answer-keys.pdf"),
  ...tmuaYear(2021, "2024/05/07141119/TMUA-2021-paper-1.pdf", "2024/05/07141121/TMUA-2021-paper-1-worked-answers.pdf", "2024/05/07141117/TMUA-2021-paper-2.pdf", "2024/05/07141118/TMUA-2021-paper-2-worked-answers.pdf", "2024/05/07141122/TMUA-2021-answer-keys.pdf"),
  ...tmuaYear(2020, "2024/05/07140953/TMUA-2020-paper-1.pdf", "2024/05/07140955/TMUA-2020-paper-1-worked-answers.pdf", "2024/05/07140951/TMUA-2020-paper-2.pdf", "2024/05/07140952/TMUA-2020-paper-2-worked-answers.pdf", "2024/05/07140956/TMUA-2020-answer-keys.pdf"),
  ...tmuaYear(2019, "2024/05/07140825/TMUA-2019-paper-1.pdf", "2024/05/07140826/TMUA-2019-paper-1-worked-answers.pdf", "2024/05/07140823/TMUA-2019-paper-2.pdf", "2024/05/07140824/TMUA-2019-paper-2-worked-answers.pdf", "2024/05/07140827/TMUA-2019-answer-keys.pdf"),
  ...tmuaYear(2018, "2024/05/07125407/TMUA-2018-paper-1.pdf", "2024/05/07125413/TMUA-2018-paper-1-worked-answers.pdf", "2024/05/07125404/TMUA-2018-paper-2.pdf", "2024/05/07125406/TMUA-2018-paper-2-worked-answers.pdf", "2024/05/07125413/TMUA-2018-answer-keys.pdf"),
  ...tmuaYear(2017, "2024/05/07125230/TMUA-2017-paper-1.pdf", "2024/05/07125231/TMUA-2017-paper-1-worked-answers.pdf", "2024/05/07125224/TMUA-2017-paper-2.pdf", "2024/05/07125228/TMUA-2017-paper-2-worked-answers.pdf", "2024/05/07125232/TMUA-2017-answer-keys.pdf"),
  ...tmuaYear(2016, "2024/05/07125112/TMUA-2016-paper-1.pdf", "2024/05/07125113/TMUA-2016-paper-1-worked-answers.pdf", "2024/05/07125102/TMUA-2016-paper-2.pdf", "2024/05/07125106/TMUA-2016-paper-2-worked-answers.pdf", "2024/05/07125113/TMUA-2016-answer-keys.pdf"),
  { group: "Guides", label: "TMUA specification", url: `${uat}2024/05/03165619/TMUA_Content_Specification.pdf` },
  { group: "Guides", label: "Notes on Logic and Proof (Paper 2)", url: `${uat}2025/06/25160507/Notes_on_Logic_and_Proof_June2025.pdf` },
  { group: "Guides", label: "Notes on Mathematics", url: `${uat}2026/06/30103537/Notes_on_Mathematics_-for_TMUA_and_ESAT_M2.pdf` },
];

const tyler = "https://www.tylertutoring.com/_files/ugd/";
const tylerPapers: Paper[] = [
  { group: "Mock papers", label: "Set A", url: `${tyler}e40201_1c5409efd7204e0a93bc1a65386184d8.pdf` },
  { group: "Mock papers", label: "Set A solutions", url: `${tyler}e40201_3f411e4d017543ac8c96f0b040b24ef6.pdf` },
  { group: "Mock papers", label: "Set B", url: `${tyler}e40201_c0a62ceec3b4493d9ae11b6e1d1f5719.pdf` },
  { group: "Mock papers", label: "Set B solutions", url: `${tyler}e40201_2a5861e2bd8b4a58ba619b45fbc3b3b2.pdf` },
  { group: "Mock papers", label: "Set C", url: `${tyler}e40201_97c2b88e4c1c41139532c7d56021b3e4.pdf` },
  { group: "Mock papers", label: "Set C solutions", url: `${tyler}e40201_26442becb4ca4095a2ba35b64729dd96.pdf` },
  { group: "Mock papers", label: "Set D", url: `${tyler}e40201_feacec67387945f880826f15128890b3.pdf` },
  { group: "Mock papers", label: "Set D solutions", url: `${tyler}e40201_117c467bb02d46de9e1179bceed73b30.pdf` },
  { group: "Mock papers", label: "Set E", url: `${tyler}e40201_fff318ac08db46a3a8d470a7b799091d.pdf` },
  { group: "Mock papers", label: "Set E solutions", url: `${tyler}e40201_0998be16de684c59a113bb0434575e6d.pdf` },
  { group: "Mock papers", label: "Implied grade boundaries (Sets A–D)", url: `${tyler}e40201_b9e00b8c1b7f4645b77c6ea7c0a9bd7b.pdf` },
];

const ox = "https://www.maths.ox.ac.uk/system/files/";
const matYear = (year: number, test: string, sol: string): Paper[] => [
  { group: String(year), label: `MAT ${year}`, url: `${ox}${test}` },
  { group: String(year), label: `Solutions ${year}`, url: `${ox}${sol}` },
];
const matPapers: Paper[] = [
  ...matYear(2025, "inline-files/test25.pdf", "inline-files/websolutions25.pdf"),
  ...matYear(2024, "attachments/test24.pdf", "attachments/websolutions24.pdf"),
  ...matYear(2023, "attachments/test23.pdf", "attachments/websolutions23_1.pdf"),
  ...matYear(2022, "attachments/test22.pdf", "attachments/websolutions22_2.pdf"),
  ...matYear(2021, "attachments/test21.pdf", "attachments/websolutions21_0.pdf"),
  ...matYear(2020, "attachments/test20_0.pdf", "attachments/websolutions20_2.pdf"),
  ...matYear(2019, "attachments/test19.pdf", "attachments/websolutions19.pdf"),
  ...matYear(2018, "attachments/test18_1.pdf", "media/websolutions18_2.pdf"),
  ...matYear(2017, "attachments/test17.pdf", "attachments/websolutions17.pdf"),
  ...matYear(2016, "attachments/test16.pdf", "attachments/websolutions16%20v2_1.pdf"),
  ...matYear(2015, "attachments/test15_1.pdf", "attachments/websolutions15_3.pdf"),
  ...matYear(2014, "attachments/test14.pdf", "attachments/websolutions14_1.pdf"),
  ...matYear(2013, "attachments/test13.pdf", "attachments/websolutions13_0.pdf"),
  ...matYear(2012, "attachments/test12.pdf", "media/websolutions12.pdf"),
  ...matYear(2011, "attachments/test11.pdf", "attachments/websolutions11_0.pdf"),
  ...matYear(2010, "attachments/test10.pdf", "attachments/websolutions10-2025.pdf"),
];

/* 11+ / ISEB ------------------------------------------------------------- */

const elevenPlus: Level = {
  id: "11-plus",
  name: "11+ and ISEB Pre-Tests",
  tag: "11+ / ISEB",
  ages: "Years 5–6 · ages 9–11",
  emoji: "🧩",
  summary:
    "The ISEB Common Pre-Tests and 11+ entrance exams: maths, reasoning and the curiosity in science that carries into 13+.",
  overview: [
    "Most leading independent schools, including Eton and Harrow, use the ISEB Common Pre-Tests: four online, adaptive, multiple-choice tests in English, maths, verbal reasoning and non-verbal reasoning, usually taken in the autumn of Year 6.",
    "Some schools still set their own papers or Common Entrance at 11+. Either way, the maths is the Key Stage 2 curriculum done quickly and accurately, with unfamiliar problems mixed in.",
  ],
  howToUse: [
    "Start with the topic list: fix gaps with the worksheets before doing timed papers.",
    "Use one short puzzle a day (NRICH or a Primary Maths Challenge question) to build problem-solving.",
    "Play with the simulations whenever a topic feels abstract. Predict first, then test.",
    "Only move to timed Pre-Test practice in the final few months, so it builds confidence rather than anxiety.",
  ],
  subjects: [
    {
      id: "maths",
      name: "Maths",
      board: "Key Stage 2 · ISEB Pre-Test",
      intro:
        "The Pre-Test maths section is about 40 minutes of adaptive questions, so speed and accuracy on the basics matter as much as the harder topics.",
      core: [
        {
          name: "BOFA 11+",
          url: "https://www.bofa11plus.com/",
          by: "Planet BOFA",
          note: "Adaptive online practice that tests, teaches and retests weak spots. What I used myself when I was preparing; there's a free trial.",
          kind: "platform",
          cost: "paid",
          myPick: true,
        },
        {
          name: "ISEB Pre-Tests Prep Pack",
          url: "https://prep-pack.iseb.co.uk/",
          by: "ISEB",
          note: "The exam board's own pack: CE 11+ maths papers plus reasoning practice.",
          kind: "official",
          cost: "paid",
        },
        {
          name: "Bond Online Premium Plus",
          url: "https://www.iseb.co.uk/families-hub/pre-tests-admissions-toolkit/preparing-for-the-pre-tests",
          by: "Bond / OUP with CENTURY",
          note: "The only online Pre-Test practice platform endorsed by ISEB.",
          kind: "platform",
          cost: "paid",
        },
        {
          name: "KS2 SATs maths papers",
          url: "https://www.gov.uk/government/collections/national-curriculum-assessments-past-test-materials",
          by: "Standards and Testing Agency",
          note: "Free official papers with mark schemes. A good end-of-Year-6 benchmark.",
          kind: "past papers",
          cost: "free",
          papers: ks2Papers,
        },
        {
          name: "Primary Mathematics Challenge",
          url: "https://www.primarymathschallenge.org.uk/",
          by: "The Mathematical Association",
          note: "25-question puzzle papers for Years 5–6, the closest free match to selective-school thinking.",
          kind: "past papers",
          cost: "free",
          papers: pmcPapers,
        },
        {
          name: "Corbettmaths Primary 5-a-day",
          url: "https://corbettmathsprimary.com/5-a-day/",
          by: "Corbettmaths",
          note: "Five mixed questions a day at four levels. Gold and Platinum for strong pupils.",
          kind: "questions",
          cost: "free",
        },
        nrich,
      ],
      topics: [
        {
          name: "Place value and number",
          focus: "Read, order and round numbers to 10 million; negatives; Roman numerals.",
          keywords: ["rounding", "negative numbers", "big numbers"],
          links: [
            corbettPrimary("Place value", "2018/07/31/place-value-questions/", "2018/07/place-value-pdf.pdf"),
            corbettPrimary("Negative numbers", "2018/07/31/negative-numbers-questions/", "2018/07/negative-numbers-pdf.pdf"),
          ],
          sims: [sim("number-line-integers", "Number Line: Integers", "Put a temperature below zero on the line, then add 7. Where do you land?")],
        },
        {
          name: "Calculation",
          focus: "Long multiplication, long division and the order of operations without a calculator.",
          keywords: ["times tables", "bidmas", "bodmas", "long division", "arithmetic"],
          links: [
            corbettPrimary("Multiplication", "2018/07/21/multiplication-questions/", "2018/07/multiplication-pdf.pdf"),
            corbettPrimary("Division", "2018/05/31/division-questions/", "2018/06/division-pdf.pdf"),
            corbettPrimary("Order of operations", "2018/07/17/order-of-operations-questions/", "2018/07/order-of-operations-pdf.pdf"),
          ],
          sims: [
            sim("area-model-multiplication", "Area Model Multiplication", "Split 23 × 14 into four rectangles. Can you see why long multiplication works?"),
            sim("arithmetic", "Arithmetic", "Race the clock on the times-tables grid, then try division mode."),
          ],
        },
        {
          name: "Factors, multiples and primes",
          focus: "Find factors and multiples quickly; recognise primes, squares and cubes.",
          keywords: ["prime numbers", "square numbers", "hcf", "lcm"],
          links: [
            corbettPrimary("Factors", "2018/07/20/factors-questions/", "2018/07/factors-pdf.pdf"),
            corbettPrimary("Prime numbers", "2018/07/17/prime-numbers-questions/", "2018/07/prime-numbers-pdf.pdf"),
            corbettPrimary("Square numbers", "2018/07/17/square-numbers-questions/", "2018/07/square-numbers-pdf.pdf"),
          ],
        },
        {
          name: "Fractions, decimals and percentages",
          focus: "Move fluently between forms; add, multiply and divide fractions; find the original amount.",
          keywords: ["fdp", "equivalent fractions", "percent"],
          links: [
            corbettPrimary("Adding fractions", "2018/07/16/adding-fractions-2-questions/", "2018/07/adding-fractions-different-denominators-pdf.pdf"),
            corbettPrimary("Fractions, decimals and percentages", "2018/07/24/fractions-decimals-and-percentages-questions/", "2018/07/fdp-pdf.pdf"),
            corbettPrimary("Finding the original", "2018/07/24/finding-the-original-questions/", "2025/11/reverse-fractions-pdf.pdf"),
          ],
          sims: [
            sim("fractions-intro", "Fractions: Intro", "Make 3/4 with cakes, then with a number line. Are they the same?"),
            sim("build-a-fraction", "Build a Fraction", "Build three different fractions that all equal one half."),
            sim("fraction-matcher", "Fraction Matcher", "Match pictures to numbers against the clock."),
          ],
        },
        {
          name: "Ratio and proportion",
          focus: "Share in a ratio, scale recipes and maps, and spot proportion in word problems.",
          keywords: ["recipes", "scale", "sharing"],
          links: [corbettPrimary("Proportion and ratio", "2018/07/31/proportion-questions/", "2018/07/proportion.pdf")],
          sims: [
            sim("ratio-and-proportion", "Ratio and Proportion", "Move both hands up keeping the ratio 1:2 the whole way. Hear the tone stay steady?"),
            sim("proportion-playground", "Proportion Playground", "Mix paint colours and keep the shade the same as you make more."),
          ],
        },
        {
          name: "Algebra",
          focus: "Sequences, substitution, simple equations and 'think of a number' problems.",
          keywords: ["equations", "sequences", "missing number"],
          links: [
            corbettPrimary("Sequences", "2018/07/31/sequences-questions/", "2018/07/sequences-pdf.pdf"),
            corbettPrimary("Equations", "2018/07/16/equations-questions/", "2018/07/equations-pdf.pdf"),
          ],
          sims: [
            sim("equality-explorer", "Equality Explorer", "Keep the scales balanced while you take the same away from both sides."),
            sim("function-builder-basics", "Function Builder: Basics", "Feed shapes through a mystery machine and work out its rule."),
          ],
        },
        {
          name: "Measurement",
          focus: "Convert units; perimeter, area and volume; time and timetables.",
          keywords: ["area", "perimeter", "volume", "units", "metric"],
          links: [
            corbettPrimary("Area of triangles", "2018/07/15/area-of-a-triangle-questions/", "2018/08/area-of-a-triangle-pdf.pdf"),
            corbettPrimary("Volume of cuboids", "2018/07/20/volume-questions/", "2018/07/volume-of-a-cuboid-pdf.pdf"),
            corbettPrimary("Units", "2018/07/31/units-questions/", "2018/07/metric-units-pdf.pdf"),
          ],
          sims: [sim("area-builder", "Area Builder", "Build two shapes with the same area but very different perimeters.")],
        },
        {
          name: "Geometry",
          focus: "Angle facts, properties of shapes, nets, coordinates and transformations.",
          keywords: ["angles", "shapes", "coordinates", "transformations"],
          links: [
            corbettPrimary("Angles in polygons", "2018/07/16/angles-in-polygons-questions/", "2018/07/angles-in-polygons-pdf.pdf"),
            corbettPrimary("Coordinates", "2018/07/16/coordinates-questions/", "2018/07/coordinates-pdf.pdf"),
            corbettPrimary("Translations", "2018/07/16/translations-questions/", "2018/07/translations-pdf.pdf"),
          ],
        },
        {
          name: "Statistics",
          focus: "Read and draw pie charts and line graphs; calculate the mean.",
          keywords: ["average", "mean", "pie chart", "graphs"],
          links: [
            corbettPrimary("Pie charts", "2018/07/31/pie-charts-questions/", "2018/07/pie-charts-pdf.pdf"),
            corbettPrimary("The mean", "2018/07/17/the-mean-questions/", "2018/07/the-mean-pdf.pdf"),
          ],
          sims: [sim("mean-share-and-balance", "Mean: Share and Balance", "Share out the chocolate so everyone gets the same: that's the mean.")],
        },
      ],
    },
    {
      id: "reasoning",
      name: "Reasoning",
      board: "ISEB Pre-Test",
      intro:
        "Reasoning rewards familiarity with the question types more than any other section, so a little regular practice goes a long way.",
      core: [
        {
          name: "BOFA 11+",
          url: "https://www.bofa11plus.com/",
          by: "Planet BOFA",
          note: "Covers verbal and non-verbal reasoning as well as maths. What I used when I was younger.",
          kind: "platform",
          cost: "paid",
          myPick: true,
        },
        {
          name: "ISEB Pre-Tests Prep Pack",
          url: "https://prep-pack.iseb.co.uk/",
          by: "ISEB",
          note: "Includes official verbal and non-verbal reasoning practice.",
          kind: "official",
          cost: "paid",
        },
        {
          name: "ISEB guide to preparing",
          url: "https://www.iseb.co.uk/families-hub/pre-tests-admissions-toolkit/preparing-for-the-pre-tests",
          by: "ISEB",
          note: "What each test looks like and how much preparation is sensible.",
          kind: "official",
          cost: "free",
        },
      ],
      topics: [
        {
          name: "Verbal reasoning",
          focus: "Codes, word links, missing letters and logic puzzles. Wide reading helps most.",
          keywords: ["vr", "codes", "vocabulary"],
        },
        {
          name: "Non-verbal reasoning",
          focus: "Sequences, odd-one-out, rotations, reflections and nets. Pattern games like Set and tangrams train the same eye.",
          keywords: ["nvr", "shapes", "patterns", "rotation"],
        },
      ],
    },
    {
      id: "science",
      name: "Science",
      board: "Key Stage 2",
      intro:
        "Science is not in the Pre-Test, but it is in Common Entrance later. Now is the time for curiosity, practicals and good habits of explaining.",
      core: [oak("Year 5 science", "science-primary-year-5/units"), oak("Year 6 science", "science-primary-year-6/units")],
      topics: [
        {
          name: "Properties and changes of materials",
          focus: "Separating mixtures, dissolving, reversible and irreversible changes.",
          keywords: ["dissolving", "mixtures", "states of matter"],
          links: [oak("Year 5 materials", "science-primary-year-5/units/properties-changes-and-separating-materials/lessons")],
          sims: [sim("states-of-matter-basics", "States of Matter: Basics", "Heat ice until it melts and boils. Watch what the particles do.")],
        },
        {
          name: "Forces and simple machines",
          focus: "Gravity, air resistance, friction, levers and pulleys.",
          keywords: ["friction", "levers", "pulleys", "gravity"],
          links: [oak("Year 5 forces", "science-primary-year-5/units/forces-including-simple-machines/lessons")],
          sims: [
            sim("forces-and-motion-basics", "Forces and Motion: Basics", "Win the tug of war with fewer people. How?"),
            sim("balancing-act", "Balancing Act", "Balance a heavy brick with a light one. Where must they sit?"),
            sim("friction", "Friction", "Rub the books together and watch the atoms heat up."),
          ],
        },
        {
          name: "Earth, Sun and Moon",
          focus: "Day and night, phases of the Moon, the solar system.",
          keywords: ["space", "planets", "moon", "orbit"],
          links: [oak("Year 5 Earth and space", "science-primary-year-5/units/earth-sun-and-moon/lessons")],
          sims: [
            sim("gravity-and-orbits", "Gravity and Orbits", "Switch gravity off. Where does the Earth go?"),
            sim("my-solar-system", "My Solar System", "Design a stable orbit for two moons."),
          ],
        },
        {
          name: "Electricity",
          focus: "Circuit symbols and how cells, bulbs and switches change a circuit.",
          keywords: ["circuits", "bulbs", "battery"],
          links: [oak("Year 6 circuits", "science-primary-year-6/units/changing-circuits/lessons")],
          sims: [sim("circuit-construction-kit-dc", "Circuit Construction Kit", "Add a second bulb. Does it get brighter or dimmer? Now try it side by side.")],
        },
        {
          name: "Light",
          focus: "Light travels in straight lines; shadows and reflection.",
          keywords: ["shadows", "reflection", "mirrors"],
          links: [oak("Year 6 light", "science-primary-year-6/units/light-and-how-it-travels/lessons")],
          sims: [
            sim("bending-light", "Bending Light", "Shine the laser into water. Why does the beam bend?"),
            sim("color-vision", "Color Vision", "Mix red and green light. What colour do you see?"),
          ],
        },
        {
          name: "Living things",
          focus: "Classification, the circulatory system, evolution and inheritance.",
          keywords: ["evolution", "heart", "classification", "adaptation"],
          links: [
            oak("Year 6 circulatory system", "science-primary-year-6/units/the-human-circulatory-system/lessons"),
            oak("Year 6 evolution", "science-primary-year-6/units/evolution-and-inheritance/lessons"),
          ],
          sims: [sim("natural-selection", "Natural Selection", "Add wolves to a snowy world. Which bunnies survive?")],
        },
      ],
    },
  ],
};

/* 13+ Common Entrance / KS3 ---------------------------------------------- */

const thirteenPlus: Level = {
  id: "13-plus",
  name: "13+ Common Entrance and Key Stage 3",
  tag: "13+ / CE",
  ages: "Years 7–8 · ages 11–13",
  emoji: "🏛️",
  summary:
    "ISEB Common Entrance at 13+, scholarship papers, Eton entry, and the Key Stage 3 maths and science that lead into GCSE.",
  overview: [
    "Common Entrance at 13+ is set by ISEB and taken in Year 8 for entry to Year 9. Maths and science are core subjects alongside English.",
    "The CE 13+ maths exam has a calculator paper and a non-calculator paper; science covers biology, chemistry and physics.",
    "Stronger candidates may sit the Common Academic Scholarship (CASE) or a school's own papers instead, such as Eton's King's Scholarship.",
  ],
  howToUse: [
    "Use the revision guide as the spine and work topic by topic.",
    "Past papers matter more here than anywhere: ISEB sells recent packs, and older papers are still valid practice.",
    "For scholarship candidates, add UKMT Junior Challenge papers and NRICH for unfamiliar problems.",
  ],
  panels: [
    {
      id: "eton-entry",
      title: "Getting into Eton",
      body: [
        "Stage 1 is the ISEB Common Pre-Test, taken in the autumn of Year 6, together with a reference from the boy's current school.",
        "Stage 2 is Eton's own assessment, usually called the Eton List Test: a one-hour adaptive online test developed with Cambridge, which aims to measure potential rather than what has already been taught. Strong candidates also have an interview with a housemaster.",
        "Boys offered a conditional place then confirm it in Year 8 by passing Common Entrance, Eton's own entrance exams or the King's Scholarship.",
        "Some boys are offered a Waiting List place instead, and are reassessed with another interview and online test in the summer of Year 7.",
        "There are no official past papers for the List Test. The best preparation is broad: confident mental maths, unfamiliar puzzles, wide reading and being comfortable explaining your thinking out loud.",
      ],
      personal:
        "I sat the Eton entrance test myself, though I honestly can't remember whether I prepared for it at all.",
      links: [
        {
          name: "Eton admissions: Years 9–13",
          url: "https://www.etoncollege.com/admissions/year-9-13/",
          by: "Eton College",
          note: "The official guide to stages, dates and conditional places.",
          kind: "official",
          cost: "free",
        },
        {
          name: "Cambridge Psychometrics on the List Test",
          url: "https://www.psychometrics.cam.ac.uk/research/eton-college",
          by: "University of Cambridge",
          note: "Background on how the List Test was developed.",
          kind: "official",
          cost: "free",
        },
        {
          name: "King's Scholarship",
          url: "https://www.etoncollege.com/admissions/year-9-13/",
          by: "Eton College",
          note: "Eton's academic scholarship exam, sat in Year 8.",
          kind: "official",
          cost: "free",
        },
      ],
    },
  ],
  subjects: [
    {
      id: "maths",
      name: "Maths",
      board: "ISEB CE 13+ · KS3",
      intro: "The CE 13+ syllabus covers number, algebra, geometry and measures, and statistics and probability.",
      core: [
        {
          name: "ISEB CE Mathematics specification",
          url: "https://www.iseb.co.uk/assessments/common-entrance/mathematics/",
          by: "ISEB",
          note: "The official syllabus and papers structure.",
          kind: "official",
          cost: "free",
        },
        {
          name: "CE 13+ Mathematics past paper bundle",
          url: "https://www.iseb.co.uk/product/mathematics-ce-13-core-past-paper-bundle",
          by: "ISEB",
          note: "Recent official papers, posted in print.",
          kind: "past papers",
          cost: "paid",
        },
        {
          name: "Common Entrance 13+ Mathematics Revision Guide",
          url: "https://hachette.co.uk/titles/stephen-froggatt/common-entrance-13-mathematics-revision-guide/9781398340916",
          by: "Galore Park / Hachette",
          note: "ISEB-endorsed revision guide for the current specification.",
          kind: "book",
          cost: "paid",
        },
        {
          name: "CASE Mathematics specimen paper",
          url: "https://www.iseb.co.uk/wp-content/uploads/CASE_Mathematics_Exam-Specimen.pdf",
          by: "ISEB",
          note: "A taste of the scholarship paper.",
          kind: "past papers",
          cost: "free",
          pdf: "https://www.iseb.co.uk/wp-content/uploads/CASE_Mathematics_Exam-Specimen.pdf",
        },
        drFrost(),
        ukmt("Junior Mathematical Challenge and Olympiad papers: the best scholarship stretch."),
        { ...nrich, url: "https://nrich.maths.org/" },
      ],
      topics: [
        { name: "Number", focus: "Fractions, decimals, percentages, indices, standard form, primes and HCF/LCM.", keywords: ["indices", "standard form", "hcf", "lcm"], sims: [sim("fractions-intro", "Fractions: Intro", "Show 7/4 as a mixed number using pies.")] },
        { name: "Calculation and estimation", focus: "Efficient written methods, rounding, bounds and checking answers.", keywords: ["estimate", "rounding"] },
        { name: "Ratio and proportion", focus: "Ratio, direct and inverse proportion, percentage change, speed.", keywords: ["speed", "percentage change"], sims: [sim("unit-rates", "Unit Rates", "Find the best value bag of fruit at the shop.")] },
        { name: "Algebra", focus: "Expressions, equations, inequalities, sequences, formulae and straight-line graphs.", keywords: ["equations", "graphs", "y = mx + c", "inequalities"], sims: [sim("equality-explorer", "Equality Explorer", "Solve 3x + 2 = 11 by keeping the scales level."), sim("graphing-lines", "Graphing Lines", "Change the gradient and intercept. What does each one do?")] },
        { name: "Geometry and measures", focus: "Angles and polygons, area and volume, circles, constructions, Pythagoras for extension.", keywords: ["angles", "circles", "pythagoras", "area"], sims: [sim("area-builder", "Area Builder", "Find the area of an awkward shape by splitting it.")] },
        { name: "Transformations", focus: "Reflection, rotation, translation and enlargement.", keywords: ["reflection", "rotation", "enlargement"] },
        { name: "Probability", focus: "Outcomes, sample spaces and relative frequency.", keywords: ["chance", "dice"], sims: [sim("plinko-probability", "Plinko Probability", "Drop 100 balls. Where do most land, and why?")] },
        { name: "Statistics", focus: "Averages and range, charts, scatter graphs and interpreting data.", keywords: ["mean", "median", "mode", "range"], sims: [sim("center-and-variability", "Center and Variability", "Kick footballs and compare the mean and median distance.")] },
      ],
    },
    {
      id: "science",
      name: "Science",
      board: "ISEB CE 13+ · KS3",
      intro: "CE science is taught as biology, chemistry and physics, with required practicals that can be examined.",
      core: [
        {
          name: "ISEB CE Science specification",
          url: "https://iseb.co.uk/assessments/common-entrance/science",
          by: "ISEB",
          note: "The official syllabus and recommended practicals.",
          kind: "official",
          cost: "free",
        },
        {
          name: "CE 13+ Science past paper bundle",
          url: "https://www.iseb.co.uk/product/science-ce-13-core-past-paper-bundle/",
          by: "ISEB",
          note: "Ten recent official exam packs.",
          kind: "past papers",
          cost: "paid",
        },
        {
          name: "Common Entrance 13+ Science Revision Guide",
          url: "https://www.hachette.co.uk/titles/louise-martine/common-entrance-13-science-revision-guide/9781398340923",
          by: "Galore Park / Hachette",
          note: "ISEB-endorsed guide covering all three sciences.",
          kind: "book",
          cost: "paid",
        },
        isaac("", "Free self-marking physics problems; the early levels suit strong KS3 pupils."),
      ],
      topics: [
        { name: "Biology: cells and organisms", focus: "Cells, tissues, organ systems, nutrition, respiration and photosynthesis.", keywords: ["cells", "photosynthesis", "respiration"] },
        { name: "Biology: ecology and inheritance", focus: "Food webs, adaptation, variation and classification.", keywords: ["food chains", "evolution", "adaptation"], sims: [sim("natural-selection", "Natural Selection", "Give the bunnies long teeth. Does the trait spread?")] },
        { name: "Chemistry: particles and materials", focus: "States of matter, separation techniques, elements, compounds and mixtures.", keywords: ["particles", "atoms", "mixtures"], sims: [sim("states-of-matter-basics", "States of Matter: Basics", "Cool neon until it freezes."), sim("build-an-atom", "Build an Atom", "Build carbon. What changes if you add a neutron?")] },
        { name: "Chemistry: reactions", focus: "Acids and alkalis, metals and reactivity, word and symbol equations.", keywords: ["acids", "ph", "equations"], sims: [sim("ph-scale", "pH Scale", "Test coffee, soap and lemon juice. Which is most acidic?"), sim("balancing-chemical-equations", "Balancing Chemical Equations", "Balance the equation for making water.")] },
        { name: "Physics: forces and motion", focus: "Speed, forces, pressure and moments.", keywords: ["speed", "moments", "pressure"], sims: [sim("forces-and-motion-basics", "Forces and Motion: Basics", "Push the crate with friction on, then off."), sim("balancing-act", "Balancing Act", "Predict where to put the bricks, then test.")] },
        { name: "Physics: energy and electricity", focus: "Energy stores and transfers, circuits, current and voltage.", keywords: ["current", "voltage", "circuits", "energy"], sims: [sim("circuit-construction-kit-dc", "Circuit Construction Kit", "Compare series and parallel bulbs with an ammeter."), sim("energy-forms-and-changes", "Energy Forms and Changes", "Follow energy from sunlight to a boiling kettle.")] },
        { name: "Physics: waves and space", focus: "Light, sound and the solar system.", keywords: ["sound", "light", "planets"], sims: [sim("sound-waves", "Sound Waves", "Turn up the frequency. What happens to the pitch?"), sim("bending-light", "Bending Light", "Find the angle where the beam stops escaping.")] },
      ],
    },
  ],
};

/* GCSE / IGCSE ----------------------------------------------------------- */

const gcse: Level = {
  id: "gcse",
  name: "GCSE and IGCSE",
  tag: "GCSE",
  ages: "Years 9–11 · ages 13–16",
  emoji: "📘",
  summary: "GCSE and IGCSE maths and sciences: exam-board-specific notes, topic questions and past papers.",
  overview: [
    "Almost everything at GCSE is exam-board specific, so the first job is to know the board and tier: Edexcel, AQA, OCR or an IGCSE.",
    "The routine that worked best for me was concise notes for each topic, then topic questions, then full past papers under time.",
  ],
  howToUse: [
    "Learn a topic from the notes, then do topic questions straight away while it is fresh.",
    "Keep a list of every question you get wrong and redo it a week later.",
    "For a grade 9, add problems from outside the course: UKMT challenges and Isaac Science.",
    "From the spring of Year 11, switch mostly to full timed papers.",
  ],
  subjects: [
    {
      id: "maths",
      name: "Maths",
      board: "Edexcel GCSE · Edexcel IGCSE",
      intro: "Fluency first: the top grades come from making no small errors as much as from solving the hard final questions.",
      core: [
        saveMyExams("gcse/maths/revision-notes/", "Board-specific revision notes and topic questions. My main notes at GCSE.", true),
        pmt("maths-revision/", "Past papers and topic questions for every board.", true),
        drFrost(true),
        ukmt("Intermediate Challenge papers: brilliant for grade 9 problem-solving.", true),
        { name: "Corbettmaths", url: "https://corbettmaths.com/contents/", note: "Videos, practice questions and the famous 5-a-day for every topic.", kind: "questions", cost: "free" },
        { name: "Maths Genie", url: "https://www.mathsgenie.co.uk/", note: "Exam questions sorted by topic and grade, with video solutions.", kind: "questions", cost: "free" },
      ],
      topics: [
        { name: "Number", focus: "Fractions, surds, indices, standard form, bounds and recurring decimals.", keywords: ["surds", "indices", "bounds"] },
        { name: "Algebra", focus: "Manipulation, quadratics, simultaneous equations, functions, inequalities and proof.", keywords: ["quadratics", "factorising", "simultaneous equations", "functions"], sims: [sim("graphing-quadratics", "Graphing Quadratics", "Move the vertex. How do a, b and c change?"), sim("equality-explorer", "Equality Explorer", "Solve two-step equations visually.")] },
        { name: "Graphs", focus: "Straight lines, quadratics, cubics, gradients and areas under graphs, transformations.", keywords: ["gradient", "y = mx + c", "graph transformations"], sims: [sim("graphing-lines", "Graphing Lines", "Find the line through two points without algebra first."), sim("function-builder-basics", "Function Builder", "Chain two functions. Does the order matter?")] },
        { name: "Ratio, proportion and rates", focus: "Direct and inverse proportion, compound measures and growth and decay.", keywords: ["proportion", "compound interest", "speed distance time"], sims: [sim("unit-rates", "Unit Rates", "Compare prices to find the best deal.")] },
        { name: "Geometry and measures", focus: "Circle theorems, trigonometry, Pythagoras in 3D, vectors and similarity.", keywords: ["trigonometry", "sohcahtoa", "circle theorems", "vectors", "pythagoras"], sims: [sim("trig-tour", "Trig Tour", "Watch sin and cos trace out as the angle turns."), sim("vector-addition", "Vector Addition", "Add two vectors tip to tail.")] },
        { name: "Probability", focus: "Tree diagrams, Venn diagrams and conditional probability.", keywords: ["tree diagrams", "venn", "conditional"], sims: [sim("plinko-probability", "Plinko Probability", "Change the probability and watch the histogram shift.")] },
        { name: "Statistics", focus: "Cumulative frequency, box plots and histograms.", keywords: ["histograms", "box plots", "cumulative frequency"], sims: [sim("center-and-variability", "Center and Variability", "Spot how one outlier moves the mean but not the median.")] },
      ],
    },
    {
      id: "physics",
      name: "Physics",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Physics marks come from equations used carefully with units, and from explanations written in the examiner's language.",
      core: [
        saveMyExams("gcse/physics/", "Notes, topic questions and past papers by board. My main notes at GCSE.", true),
        pmt("physics-revision/", "Past papers, notes and flashcards by board.", true),
        isaac("", "Free problems that go beyond the textbook. I used these sometimes for stretch.", true),
        { name: "Cognito", url: "https://cognitoedu.org/", note: "Short, clear video lessons with questions for each topic.", kind: "video", cost: "free" },
        { name: "Seneca", url: "https://senecalearning.com/en-GB/", note: "Spaced-repetition revision courses for every board.", kind: "platform", cost: "freemium" },
      ],
      topics: [
        { name: "Forces and motion", focus: "Kinematics, Newton's laws, momentum and stopping distances.", keywords: ["newton", "momentum", "acceleration", "velocity"], sims: [sim("forces-and-motion-basics", "Forces and Motion: Basics", "Find the force needed to keep the crate moving at constant speed."), sim("collision-lab", "Collision Lab", "Check momentum is conserved in an elastic collision.")] },
        { name: "Energy", focus: "Stores, transfers, efficiency, power and specific heat capacity.", keywords: ["kinetic energy", "potential energy", "efficiency", "power"], sims: [sim("energy-skate-park-basics", "Energy Skate Park: Basics", "Where on the track is the skater fastest? Check with the bar chart."), sim("energy-forms-and-changes", "Energy Forms and Changes", "Trace each energy transfer in a power station.")] },
        { name: "Electricity", focus: "Circuits, resistance, I–V graphs, power and mains electricity.", keywords: ["resistance", "ohm's law", "current", "voltage"], sims: [sim("circuit-construction-kit-dc", "Circuit Construction Kit", "Measure V and I for a resistor and plot the I–V graph.")] },
        { name: "Waves", focus: "Wave properties, the electromagnetic spectrum, reflection and refraction.", keywords: ["refraction", "frequency", "wavelength", "em spectrum"], sims: [sim("wave-on-a-string", "Wave on a String", "Double the frequency. What happens to the wavelength?"), sim("bending-light", "Bending Light", "Measure angles and check Snell's law.")] },
        { name: "Particle model and pressure", focus: "Density, changes of state, gas pressure and fluid pressure.", keywords: ["density", "pressure", "gas laws"], sims: [sim("density", "Density", "Find the mystery block's material from its density."), sim("gas-properties", "Gas Properties", "Heat the gas at fixed volume. What happens to pressure?"), sim("under-pressure", "Under Pressure", "How does pressure change with depth?")] },
        { name: "Magnetism and electromagnetism", focus: "Fields, the motor effect, induction and transformers.", keywords: ["magnetic field", "induction", "transformers", "motor"], sims: [sim("magnets-and-electromagnets", "Magnets and Electromagnets", "Make the electromagnet stronger in two different ways."), sim("faradays-electromagnetic-lab", "Faraday's Electromagnetic Lab", "Light the bulb by moving the magnet.")] },
        { name: "Atomic and nuclear physics", focus: "Atomic structure, radioactive decay, half-life and nuclear energy.", keywords: ["radioactivity", "half life", "isotopes"], sims: [sim("build-an-atom", "Build an Atom", "Make an unstable nucleus. What makes it unstable?"), sim("isotopes-and-atomic-mass", "Isotopes and Atomic Mass", "Mix isotopes and watch the average mass.")] },
        { name: "Space", focus: "The solar system, orbits, the life cycle of stars and red-shift.", keywords: ["orbits", "stars", "red shift"], sims: [sim("gravity-and-orbits", "Gravity and Orbits", "Double the Sun's mass. What happens to the year?")] },
      ],
    },
    {
      id: "chemistry",
      name: "Chemistry",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Chemistry rewards precise definitions and confident calculations, so learn both together.",
      core: [
        saveMyExams("gcse/chemistry/", "Notes, topic questions and past papers by board.", true),
        pmt("chemistry-revision/", "Past papers and revision notes.", true),
        { name: "Cognito", url: "https://cognitoedu.org/", note: "Video lessons and questions.", kind: "video", cost: "free" },
      ],
      topics: [
        { name: "Atomic structure and the periodic table", focus: "Electron configuration, isotopes and group trends.", keywords: ["electrons", "periodic table", "isotopes"], sims: [sim("build-an-atom", "Build an Atom", "Build a stable ion of sodium."), sim("isotopes-and-atomic-mass", "Isotopes and Atomic Mass", "Why is chlorine's mass 35.5?")] },
        { name: "Bonding and structure", focus: "Ionic, covalent and metallic bonding and their properties.", keywords: ["ionic", "covalent", "metallic", "shapes"], sims: [sim("molecule-shapes", "Molecule Shapes", "Add lone pairs. Why does the shape change?"), sim("states-of-matter-basics", "States of Matter: Basics", "Compare particle motion in each state.")] },
        { name: "Quantitative chemistry", focus: "Moles, reacting masses, concentration and gas volumes.", keywords: ["moles", "concentration", "yield"], sims: [sim("reactants-products-and-leftovers", "Reactants, Products and Leftovers", "Which reactant runs out first?"), sim("molarity", "Molarity", "Make a 1 mol/dm³ solution, then dilute it.")] },
        { name: "Chemical changes", focus: "Acids, salts, reactivity and electrolysis.", keywords: ["acids", "ph", "electrolysis", "salts"], sims: [sim("ph-scale", "pH Scale", "Dilute an acid. Does the pH go up or down?"), sim("balancing-chemical-equations", "Balancing Chemical Equations", "Balance the combustion of methane.")] },
        { name: "Energy and rates", focus: "Exothermic and endothermic reactions, rates and equilibrium.", keywords: ["rates of reaction", "equilibrium", "exothermic"] },
        { name: "Organic chemistry", focus: "Alkanes, alkenes, alcohols, carboxylic acids and polymers.", keywords: ["alkanes", "alkenes", "polymers"] },
        { name: "Chemical analysis", focus: "Tests for ions and gases, chromatography.", keywords: ["chromatography", "flame tests"], sims: [sim("concentration", "Concentration", "Add solute until the solution is saturated.")] },
      ],
    },
    {
      id: "biology",
      name: "Biology",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Biology is long, so steady spaced revision beats cramming here more than anywhere.",
      core: [
        saveMyExams("gcse/biology/", "Notes, topic questions and past papers by board.", true),
        pmt("biology-revision/", "Past papers and revision notes.", true),
        { name: "Seneca", url: "https://senecalearning.com/en-GB/", note: "Good for spaced recall of facts.", kind: "platform", cost: "freemium" },
      ],
      topics: [
        { name: "Cells and transport", focus: "Cell structure, microscopy, diffusion, osmosis and active transport.", keywords: ["osmosis", "diffusion", "microscopy"] },
        { name: "Organisation and nutrition", focus: "Enzymes, digestion, the heart and lungs, plant tissues.", keywords: ["enzymes", "digestion", "heart"] },
        { name: "Infection and response", focus: "Pathogens, the immune system and vaccination.", keywords: ["immune", "vaccines", "disease"] },
        { name: "Bioenergetics", focus: "Photosynthesis and respiration.", keywords: ["photosynthesis", "respiration"] },
        { name: "Homeostasis and response", focus: "The nervous system, hormones and control of blood glucose.", keywords: ["hormones", "nervous system", "insulin"] },
        { name: "Inheritance and evolution", focus: "DNA, genetic crosses, variation and natural selection.", keywords: ["dna", "genetics", "punnett square", "evolution"], sims: [sim("natural-selection", "Natural Selection", "Introduce a mutation and change the environment."), sim("gene-expression-essentials", "Gene Expression Essentials", "Build a protein from a gene.")] },
        { name: "Ecology", focus: "Ecosystems, cycles and human impact.", keywords: ["ecosystems", "carbon cycle", "climate"], sims: [sim("greenhouse-effect", "Greenhouse Effect", "Add greenhouse gases and watch the temperature.")] },
      ],
    },
  ],
};

/* A-Level ---------------------------------------------------------------- */

const aLevel: Level = {
  id: "a-level",
  name: "A-Level and university admissions",
  tag: "A-Level",
  ages: "Years 12–13 · ages 16–18",
  emoji: "🎓",
  summary:
    "A-Level Maths, Further Maths, Physics and Economics, plus the TMUA. The resources I used for my own A*s.",
  overview: [
    "At A-Level the difference between an A and an A* is usually unfamiliar, multi-step problems. Understanding beats memorising.",
    "These lists start with the resources I relied on myself, then the best of the rest.",
  ],
  howToUse: [
    "Use the textbook or notes to learn, a question bank to practise, and past papers to finish.",
    "Mark past papers strictly with the mark scheme and read the examiner reports: they show exactly where marks go.",
    "For top grades, add problems from outside the specification: Isaac Science, MadAsMaths and TMUA-style questions.",
  ],
  subjects: [
    {
      id: "maths",
      name: "Mathematics",
      board: "OCR A H240",
      intro: "Pure is two-thirds of the course; statistics and mechanics are where marks are most often thrown away.",
      core: [
        { name: "Official OCR-endorsed textbooks", url: "https://mei.org.uk/students/a-level-mathematics/resources", by: "Hachette Learning / MEI", note: "The OCR-matched textbooks, linked to Integral. I worked through these constantly.", kind: "book", cost: "paid", myPick: true },
        { name: "OCR past papers", url: "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-a-h230-h240-from-2017/assessment/", by: "OCR", note: "Past papers, mark schemes and examiner reports for Maths A.", kind: "past papers", cost: "free", myPick: true },
        { name: "Integral", url: "https://integralmaths.org/a-level/students", by: "MEI", note: "Full coverage of every topic with extra questions and tests. My go-to for more practice.", kind: "platform", cost: "paid", myPick: true },
        pmt("maths-revision/", "Past papers, solution banks and topic questions. I used it sometimes.", true),
        madasmaths("Huge collections of harder practice papers and booklets. Good for stretch.", true),
        saveMyExams("a-level/maths/", "Notes, topic questions and past papers by board."),
        drFrost(),
        { name: "ExamSolutions", url: "https://www.examsolutions.net/", note: "Video walk-throughs of past-paper questions.", kind: "video", cost: "free" },
      ],
      topics: [
        { name: "Proof and algebra", focus: "Proof by contradiction, partial fractions, functions and modulus.", keywords: ["proof", "partial fractions", "modulus", "functions"] },
        { name: "Coordinate geometry", focus: "Circles, parametric equations.", keywords: ["circles", "parametric"], sims: [sim("graphing-quadratics", "Graphing Quadratics", "Complete the square by dragging the vertex.")] },
        { name: "Sequences and series", focus: "Arithmetic and geometric series, binomial expansion.", keywords: ["binomial", "geometric series", "arithmetic series"] },
        { name: "Trigonometry", focus: "Radians, identities, compound angles and harmonic form.", keywords: ["trig", "radians", "identities", "harmonic form"], sims: [sim("trig-tour", "Trig Tour", "Follow sin, cos and tan round the unit circle in radians."), sim("fourier-making-waves", "Fourier: Making Waves", "Add sine waves to build a square wave.")] },
        { name: "Exponentials and logarithms", focus: "Laws of logs, modelling and linearising data.", keywords: ["logs", "exponential", "ln", "e"], sims: [sim("curve-fitting", "Curve Fitting", "Fit an exponential-looking dataset with different curves.")] },
        { name: "Differentiation", focus: "Chain, product and quotient rules, implicit and parametric differentiation.", keywords: ["calculus", "chain rule", "product rule", "derivative"], sims: [sim("calculus-grapher", "Calculus Grapher", "Sketch f(x) and watch f'(x) and ∫f appear.")] },
        { name: "Integration", focus: "Substitution, by parts, partial fractions and differential equations.", keywords: ["calculus", "integration by parts", "substitution", "differential equations"], sims: [sim("calculus-grapher", "Calculus Grapher", "Shade the area under a curve and compare with the integral.")] },
        { name: "Numerical methods", focus: "Root finding, Newton–Raphson and the trapezium rule.", keywords: ["newton raphson", "trapezium rule", "iteration"] },
        { name: "Vectors", focus: "Vectors in 3D and their applications.", keywords: ["vectors"], sims: [sim("vector-addition", "Vector Addition", "Resolve a vector into components and recombine it.")] },
        { name: "Statistics", focus: "Distributions, hypothesis testing and the large data set.", keywords: ["binomial distribution", "normal distribution", "hypothesis testing", "stats"], sims: [sim("plinko-probability", "Plinko Probability", "See a binomial distribution emerge."), sim("least-squares-regression", "Least-Squares Regression", "Place points and find the line of best fit.")] },
        { name: "Mechanics", focus: "Kinematics, forces, moments and projectiles.", keywords: ["suvat", "projectiles", "moments", "mech"], sims: [sim("projectile-motion", "Projectile Motion", "Which launch angle goes furthest with air resistance off? And on?"), sim("balancing-act", "Balancing Act", "Moments on a plank.")] },
      ],
    },
    {
      id: "further-maths",
      name: "Further Mathematics",
      board: "OCR A H245",
      intro: "Further Maths is where clear written reasoning pays off. Work slowly and set out every step.",
      core: [
        { name: "Official OCR-endorsed textbooks", url: "https://mei.org.uk/students/a-level-further-mathematics/resources", by: "Hachette Learning / MEI", note: "The OCR-matched textbooks, linked to Integral. I used these constantly.", kind: "book", cost: "paid", myPick: true },
        { name: "OCR past papers", url: "https://www.ocr.org.uk/qualifications/as-and-a-level/further-mathematics-a-h235-h245-from-2017/assessment/", by: "OCR", note: "Past papers, mark schemes and examiner reports. Past papers were the core of my revision.", kind: "past papers", cost: "free", myPick: true },
        { name: "Integral", url: "https://integralmaths.org/a-level/students", by: "MEI", note: "Extra questions and tests for every Further Maths topic.", kind: "platform", cost: "paid", myPick: true },
        pmt("maths-revision/", "Past papers and solution banks. I used it sometimes.", true),
        madasmaths("Large sets of harder further-pure questions. I used these for stretch.", true),
        saveMyExams("a-level/further-maths/ocr/a", "Notes and questions for OCR Further Maths A."),
      ],
      topics: [
        { name: "Complex numbers", focus: "Argand diagrams, loci, de Moivre and roots of unity.", keywords: ["argand", "de moivre", "roots of unity", "imaginary"] },
        { name: "Matrices", focus: "Transformations, determinants, inverses and invariant lines.", keywords: ["determinant", "inverse", "transformations"] },
        { name: "Further vectors", focus: "Lines and planes, scalar and vector products.", keywords: ["planes", "cross product", "dot product"], sims: [sim("vector-addition-equations", "Vector Addition: Equations", "Build a vector equation and check it graphically.")] },
        { name: "Series and induction", focus: "Summation, method of differences and proof by induction.", keywords: ["induction", "method of differences", "sigma"] },
        { name: "Further calculus", focus: "Volumes of revolution, improper integrals, Maclaurin series.", keywords: ["maclaurin", "volume of revolution", "improper integrals"], sims: [sim("calculus-grapher", "Calculus Grapher", "See how an integral accumulates area.")] },
        { name: "Polar coordinates and hyperbolics", focus: "Curves, areas and hyperbolic functions.", keywords: ["polar", "sinh", "cosh"] },
        { name: "Differential equations", focus: "First and second order, simple harmonic motion and damping.", keywords: ["shm", "damping", "second order"], sims: [sim("pendulum-lab", "Pendulum Lab", "Check the period depends on length but not mass (for small swings)."), sim("masses-and-springs-basics", "Masses and Springs", "Add damping and watch the oscillation decay.")] },
        { name: "Further statistics and mechanics", focus: "The options: distributions and tests, or momentum, energy and circular motion.", keywords: ["poisson", "momentum", "circular motion"], sims: [sim("collision-lab", "Collision Lab", "Try a 2D oblique collision and check momentum both ways.")] },
      ],
    },
    {
      id: "physics",
      name: "Physics",
      board: "Eduqas A420",
      intro: "Physics past papers are the best teacher: the same ideas return in new forms year after year.",
      core: [
        { name: "Eduqas past papers", url: "https://eduqas.co.uk/qualifications/physics-asa-level", by: "Eduqas", note: "Past papers and mark schemes. These and my school notes were what I mostly used.", kind: "past papers", cost: "free", myPick: true },
        pmt("physics-revision/", "Eduqas papers by component, plus notes and flashcards. I used it sometimes.", true),
        isaac("physics/a_level", "The best free problem-solving practice for A-Level physics. I used it sometimes.", true),
        saveMyExams("a-level/physics/wjec-eduqas/", "Notes, topic questions and past papers for Eduqas."),
        { name: "Physics Online", url: "https://www.physicsonline.com", note: "Clear video lessons for every topic.", kind: "video", cost: "freemium" },
      ],
      topics: [
        { name: "Newtonian physics", focus: "Kinematics, dynamics, momentum, energy and circular motion.", keywords: ["suvat", "momentum", "circular motion"], sims: [sim("projectile-motion", "Projectile Motion", "Match your suvat prediction to the simulation."), sim("collision-lab", "Collision Lab", "Is kinetic energy conserved in an inelastic collision?")] },
        { name: "Oscillations and thermal physics", focus: "SHM, ideal gases and the kinetic theory.", keywords: ["shm", "ideal gas", "kinetic theory"], sims: [sim("pendulum-lab", "Pendulum Lab", "Measure g using the period."), sim("gas-properties", "Gas Properties", "Test pV = nRT one variable at a time.")] },
        { name: "Electricity", focus: "Circuits, internal resistance, capacitance and potential dividers.", keywords: ["internal resistance", "capacitors", "potential divider"], sims: [sim("circuit-construction-kit-dc", "Circuit Construction Kit", "Add internal resistance to a battery and watch terminal pd drop."), sim("capacitor-lab-basics", "Capacitor Lab: Basics", "Change the plate separation. What happens to capacitance?")] },
        { name: "Fields", focus: "Gravitational, electric and magnetic fields; electromagnetic induction.", keywords: ["coulomb", "electric field", "gravitational field", "induction"], sims: [sim("charges-and-fields", "Charges and Fields", "Map equipotentials around two charges."), sim("coulombs-law", "Coulomb's Law", "Double the distance. What happens to the force?"), sim("faradays-electromagnetic-lab", "Faraday's Electromagnetic Lab", "Make a generator.")] },
        { name: "Waves and light", focus: "Interference, diffraction, refraction and the photoelectric effect.", keywords: ["interference", "diffraction", "double slit", "photoelectric"], sims: [sim("wave-interference", "Wave Interference", "Set up a double slit and measure the fringe spacing."), sim("bending-light", "Bending Light", "Find the critical angle for glass.")] },
        { name: "Nuclear and particle physics", focus: "Radioactivity, nuclear energy and the standard model.", keywords: ["radioactivity", "half life", "standard model"], sims: [sim("models-of-the-hydrogen-atom", "Models of the Hydrogen Atom", "Compare the Bohr model with the real spectrum.")] },
        { name: "Astrophysics and options", focus: "Stars, cosmology and the chosen option.", keywords: ["stars", "cosmology", "hubble"], sims: [sim("gravity-and-orbits", "Gravity and Orbits", "Check Kepler's third law.")] },
        { name: "Practical skills", focus: "Uncertainties, graphs and the required practicals.", keywords: ["uncertainty", "errors", "practicals"], sims: [sim("least-squares-regression", "Least-Squares Regression", "Fit a best-fit line and think about its uncertainty.")] },
      ],
    },
    {
      id: "economics",
      name: "Economics",
      board: "Edexcel A 9EC0",
      intro: "Top marks come from clear chains of analysis and real evaluation, not from more content.",
      core: [
        { name: "Expert Tuition", url: "https://expert-tuition.co.uk/exam-past-papers/a-level-economics/", note: "Past-paper questions sorted by topic with mark schemes. My most-used economics resource.", kind: "past papers", cost: "free", myPick: true },
        saveMyExams("a-level/economics-a/edexcel/17/revision-notes", "Concise notes for Edexcel Economics A. I used these sometimes.", true),
        { name: "tutor2u", url: "https://tutor2u.net/economics/collections/study-notes-for-edexcel-economics", note: "Study notes for every Edexcel topic, plus excellent diagrams.", kind: "notes", cost: "freemium" },
        { name: "Physics & Maths Tutor", url: "https://www.physicsandmathstutor.com/economics-revision/a-level-edexcel-a/", note: "Past papers and notes for Edexcel A.", kind: "past papers", cost: "free" },
        { name: "EconplusDal", url: "https://www.youtube.com/@EconplusDal", note: "Short videos on every topic and on exam technique.", kind: "video", cost: "free" },
      ],
      topics: [
        { name: "Theme 1: markets and market failure", focus: "Demand and supply, elasticities, externalities and government intervention.", keywords: ["supply and demand", "elasticity", "externalities", "micro"] },
        { name: "Theme 2: the UK economy", focus: "AD/AS, growth, inflation, unemployment and policy.", keywords: ["ad as", "inflation", "unemployment", "macro", "fiscal policy", "monetary policy"] },
        { name: "Theme 3: business behaviour and labour markets", focus: "Costs and revenues, market structures, contestability and wages.", keywords: ["monopoly", "oligopoly", "game theory", "labour market"] },
        { name: "Theme 4: a global perspective", focus: "Trade, development, the financial sector and the role of the state.", keywords: ["trade", "development", "globalisation", "exchange rates"] },
        { name: "Essay technique", focus: "Knowledge, application, analysis and evaluation in every paragraph.", keywords: ["essays", "evaluation", "25 marker", "kaa"] },
      ],
    },
    {
      id: "tmua",
      name: "TMUA",
      board: "Test of Mathematics for University Admission",
      intro:
        "For Cambridge, Oxford, Imperial, LSE, Warwick and others. I took the TMUA for Cambridge Economics, and these are the resources that actually made the difference.",
      core: [
        { name: "JZMaths", url: "https://jzmaths.com/", by: "Joe Zhou", note: "By far the best TMUA resource I used: mock papers in a Pearson VUE-style exam simulator, topic practice and clear videos.", kind: "platform", cost: "freemium", myPick: true },
        { name: "Tyler Tutoring", url: "https://www.tylertutoring.com/resources", by: "Jackie Tyler", note: "Free worksheets by topic and mock papers that feel remarkably like the real exam. I used these a lot.", kind: "past papers", cost: "free", myPick: true, papers: tylerPapers },
        { name: "R2Drew2 walkthroughs", url: "https://www.youtube.com/results?search_query=R2Drew2+TMUA", by: "Rob Drew", note: "Video walkthroughs of past and mock TMUA papers. Great when you're stuck on a question.", kind: "video", cost: "free", myPick: true },
        { name: "Official TMUA past papers", url: "https://esat-tmua.ac.uk/tmua-preparation-materials/", by: "UAT-UK", note: "Every paper from 2016 to 2023 with official worked answers, plus the specification and logic guide.", kind: "official", cost: "free", papers: tmuaPapers },
        { name: "Oxford MAT past papers", url: "https://www.maths.ox.ac.uk/r/mat", by: "University of Oxford", note: "Old MAT papers and solutions: excellent extra TMUA-style practice, especially the multiple-choice questions. I used these too.", kind: "past papers", cost: "free", myPick: true, papers: matPapers },
        madasmaths("Harder algebra and calculus practice for speed and fluency."),
      ],
      topics: [
        { name: "Paper 1: applying mathematical knowledge", focus: "A-Level pure maths used quickly and without a calculator: algebra, graphs, calculus, sequences, trigonometry.", keywords: ["tmua paper 1", "non calculator", "speed"] },
        { name: "Paper 2: mathematical reasoning", focus: "Logic, proof, necessary and sufficient conditions, and spotting errors in arguments.", keywords: ["tmua paper 2", "logic", "proof", "necessary and sufficient", "if and only if"], links: [{ name: "UAT-UK: Notes on Logic and Proof", url: `${uat}2025/06/25160507/Notes_on_Logic_and_Proof_June2025.pdf`, by: "UAT-UK", note: "The official guide to the logic in Paper 2.", kind: "official", cost: "free", pdf: `${uat}2025/06/25160507/Notes_on_Logic_and_Proof_June2025.pdf` }] },
        { name: "Timing and strategy", focus: "20 questions in 75 minutes per paper: skip, guess and return. There's no negative marking.", keywords: ["timing", "exam technique", "guessing"] },
      ],
    },
  ],
};

export const levels: Level[] = [elevenPlus, thirteenPlus, gcse, aLevel];

export function getLevel(id: string): Level | undefined {
  return levels.find((level) => level.id === id);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function topicAnchor(levelId: string, subjectId: string, topicName: string): string {
  return `${levelId}--${subjectId}--${slugify(topicName)}`;
}
