// Curated study resources for tutoring.williamparsons.me/resources.
// Edit this file to add, remove or re-rank resources. Games live in games.ts.

export type ResourceKind =
  | "notes"
  | "questions"
  | "past papers"
  | "video"
  | "interactive"
  | "book"
  | "platform"
  | "official";

export type Resource = {
  name: string;
  url: string;
  by?: string;
  note: string;
  kind: ResourceKind;
  cost: "free" | "paid" | "freemium";
  /** Something William used heavily himself. */
  myPick?: boolean;
};

export type Topic = {
  name: string;
  /** What to be able to do by the end of the topic. */
  focus: string;
  links?: Resource[];
};

export type Subject = {
  id: string;
  name: string;
  board?: string;
  intro: string;
  core: Resource[];
  topics: Topic[];
};

export type LevelId = "11-plus" | "13-plus" | "gcse" | "a-level";

export type Level = {
  id: LevelId;
  name: string;
  tag: string;
  ages: string;
  summary: string;
  overview: string[];
  howToUse: string[];
  subjects: Subject[];
};

const corbettPrimary = (topic: string, path: string): Resource => ({
  name: `Corbettmaths Primary: ${topic}`,
  url: `https://corbettmathsprimary.com/${path}`,
  by: "Corbettmaths",
  note: "Worksheet with answers, plus a short video on the contents page.",
  kind: "questions",
  cost: "free",
});

const phet = (title: string, slug: string, note: string): Resource => ({
  name: `PhET: ${title}`,
  url: `https://phet.colorado.edu/en/simulations/${slug}`,
  by: "University of Colorado",
  note,
  kind: "interactive",
  cost: "free",
});

const oak = (title: string, path: string): Resource => ({
  name: `Oak: ${title}`,
  url: `https://www.thenational.academy/pupils/programmes/${path}`,
  by: "Oak National Academy",
  note: "Video lessons, each ending in a short quiz.",
  kind: "video",
  cost: "free",
});

/* Shared platforms ------------------------------------------------------- */

const saveMyExams = (path: string, note: string, myPick = false): Resource => ({
  name: "Save My Exams",
  url: `https://www.savemyexams.com/${path}`,
  note,
  kind: "notes",
  cost: "freemium",
  myPick,
});

const pmt = (path: string, note: string): Resource => ({
  name: "Physics & Maths Tutor",
  url: `https://www.physicsandmathstutor.com/${path}`,
  note,
  kind: "past papers",
  cost: "free",
});

const nrich: Resource = {
  name: "NRICH",
  url: "https://nrich.maths.org/students/primary",
  by: "University of Cambridge",
  note: "Rich problems by topic. The best free source of maths that makes you think rather than repeat.",
  kind: "questions",
  cost: "free",
};

const drFrost: Resource = {
  name: "Dr Frost Maths",
  url: "https://www.drfrost.org/students",
  note: "Free self-marking practice, videos and real past-paper questions from upper KS2 to A-Level.",
  kind: "platform",
  cost: "free",
};

const ukmt: Resource = {
  name: "UKMT challenge papers",
  url: "https://ukmt.org.uk/competition-papers",
  by: "UK Mathematics Trust",
  note: "Junior, Intermediate and Senior Challenge papers with solutions. Ideal stretch.",
  kind: "past papers",
  cost: "free",
};

/* 11+ / ISEB ------------------------------------------------------------- */

const elevenPlus: Level = {
  id: "11-plus",
  name: "11+ and ISEB Pre-Tests",
  tag: "11+ / ISEB",
  ages: "Years 5–6 · ages 9–11",
  summary:
    "The ISEB Common Pre-Tests and 11+ entrance exams: maths, reasoning and the curiosity in science that carries into 13+.",
  overview: [
    "Most leading independent schools, including Eton and Harrow, use the ISEB Common Pre-Tests: four online, adaptive, multiple-choice tests in English, maths, verbal reasoning and non-verbal reasoning, usually taken in the autumn of Year 6.",
    "Some schools still set their own papers or Common Entrance at 11+. Either way, the maths is the Key Stage 2 curriculum done quickly and accurately, with unfamiliar problems mixed in.",
    "For Eton, a good Pre-Test leads to a second stage of testing and interview, and then a conditional place confirmed by exams in Year 8.",
  ],
  howToUse: [
    "Start with the topic list: fix gaps with the worksheets before doing timed papers.",
    "Use one short puzzle a day (NRICH or a Primary Maths Challenge question) to build problem-solving.",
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
        {
          name: "Primary Mathematics Challenge papers",
          url: "https://www.primarymathschallenge.org.uk/",
          by: "The Mathematical Association",
          note: "25-question puzzle papers for Years 5–6, the closest free match to selective-school thinking.",
          kind: "past papers",
          cost: "free",
        },
      ],
      topics: [
        {
          name: "Place value and number",
          focus: "Read, order and round numbers to 10 million; negatives; Roman numerals.",
          links: [
            corbettPrimary("Place value", "2018/07/31/place-value-questions/"),
            corbettPrimary("Negative numbers", "2018/07/31/negative-numbers-questions/"),
            phet("Number Line: Integers", "number-line-integers", "Negative numbers as positions on a line."),
          ],
        },
        {
          name: "Calculation",
          focus: "Long multiplication, long division and the order of operations without a calculator.",
          links: [
            corbettPrimary("Multiplication", "2018/07/21/multiplication-questions/"),
            corbettPrimary("Division", "2018/05/31/division-questions/"),
            corbettPrimary("Order of operations", "2018/07/17/order-of-operations-questions/"),
            phet("Area Model Multiplication", "area-model-multiplication", "Why long multiplication works."),
          ],
        },
        {
          name: "Factors, multiples and primes",
          focus: "Find factors and multiples quickly; recognise primes, squares and cubes.",
          links: [
            corbettPrimary("Factors", "2018/07/20/factors-questions/"),
            corbettPrimary("Prime numbers", "2018/07/17/prime-numbers-questions/"),
            corbettPrimary("Square numbers", "2018/07/17/square-numbers-questions/"),
          ],
        },
        {
          name: "Fractions, decimals and percentages",
          focus: "Move fluently between forms; add, multiply and divide fractions; find the original amount.",
          links: [
            corbettPrimary("Adding fractions", "2018/07/16/adding-fractions-2-questions/"),
            corbettPrimary("Fractions, decimals and percentages", "2018/07/24/fractions-decimals-and-percentages-questions/"),
            corbettPrimary("Finding the original", "2018/07/24/finding-the-original-questions/"),
            phet("Fractions Intro", "fractions-intro", "Builds the picture of a fraction before the rules."),
          ],
        },
        {
          name: "Ratio and proportion",
          focus: "Share in a ratio, scale recipes and maps, and spot proportion in word problems.",
          links: [
            corbettPrimary("Proportion and ratio", "2018/07/31/proportion-questions/"),
            phet("Ratio and Proportion", "ratio-and-proportion", "Feel a ratio by moving both hands."),
          ],
        },
        {
          name: "Algebra",
          focus: "Sequences, substitution, simple equations and 'think of a number' problems.",
          links: [
            corbettPrimary("Sequences", "2018/07/31/sequences-questions/"),
            corbettPrimary("Equations", "2018/07/16/equations-questions/"),
            phet("Equality Explorer", "equality-explorer", "Equations as balancing scales."),
          ],
        },
        {
          name: "Measurement",
          focus: "Convert units; perimeter, area and volume; time and timetables.",
          links: [
            corbettPrimary("Area of triangles", "2018/07/15/area-of-a-triangle-questions/"),
            corbettPrimary("Volume of cuboids", "2018/07/20/volume-questions/"),
            corbettPrimary("Units", "2018/07/31/units-questions/"),
            phet("Area Builder", "area-builder", "Build shapes and compare area with perimeter."),
          ],
        },
        {
          name: "Geometry",
          focus: "Angle facts, properties of shapes, nets, coordinates and transformations.",
          links: [
            corbettPrimary("Angles in polygons", "2018/07/16/angles-in-polygons-questions/"),
            corbettPrimary("Coordinates", "2018/07/16/coordinates-questions/"),
            corbettPrimary("Translations", "2018/07/16/translations-questions/"),
          ],
        },
        {
          name: "Statistics",
          focus: "Read and draw pie charts and line graphs; calculate the mean.",
          links: [
            corbettPrimary("Pie charts", "2018/07/31/pie-charts-questions/"),
            corbettPrimary("The mean", "2018/07/17/the-mean-questions/"),
            phet("Mean: Share and Balance", "mean-share-and-balance", "The mean as levelling out."),
          ],
        },
      ],
    },
    {
      id: "reasoning",
      name: "Verbal and non-verbal reasoning",
      board: "ISEB Pre-Test",
      intro:
        "Reasoning rewards familiarity with the question types more than any other section, so a little regular practice goes a long way.",
      core: [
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
        },
        {
          name: "Non-verbal reasoning",
          focus: "Sequences, odd-one-out, rotations, reflections and nets. Pattern games like Set and tangrams train the same eye.",
        },
      ],
    },
    {
      id: "science",
      name: "Science",
      board: "Key Stage 2",
      intro:
        "Science is not in the Pre-Test, but it is in Common Entrance later. Now is the time for curiosity, practicals and good habits of explaining.",
      core: [
        phet("Circuit Construction Kit", "circuit-construction-kit-dc", "Build circuits and see what changes."),
        phet("Forces and Motion: Basics", "forces-and-motion-basics", "Balanced and unbalanced forces."),
        phet("Gravity and Orbits", "gravity-and-orbits", "Sun, Earth and Moon in motion."),
      ],
      topics: [
        { name: "Properties and changes of materials", focus: "Separating mixtures, reversible and irreversible changes.", links: [oak("Year 5 materials", "science-primary-year-5/units/properties-changes-and-separating-materials/lessons")] },
        { name: "Forces and simple machines", focus: "Gravity, air resistance, friction, levers and pulleys.", links: [oak("Year 5 forces", "science-primary-year-5/units/forces-including-simple-machines/lessons"), phet("Balancing Act", "balancing-act", "Levers and moments.")] },
        { name: "Earth, Sun and Moon", focus: "Day and night, phases of the Moon, the solar system.", links: [oak("Year 5 Earth and space", "science-primary-year-5/units/earth-sun-and-moon/lessons"), phet("My Solar System", "my-solar-system", "Design your own orbits.")] },
        { name: "Electricity", focus: "Circuit symbols and how cells, bulbs and switches change a circuit.", links: [oak("Year 6 circuits", "science-primary-year-6/units/changing-circuits/lessons")] },
        { name: "Light", focus: "Light travels in straight lines; shadows and reflection.", links: [oak("Year 6 light", "science-primary-year-6/units/light-and-how-it-travels/lessons"), phet("Bending Light", "bending-light", "Reflection and refraction.")] },
        { name: "Living things", focus: "Classification, the circulatory system, evolution and inheritance.", links: [oak("Year 6 circulatory system", "science-primary-year-6/units/the-human-circulatory-system/lessons"), oak("Year 6 evolution", "science-primary-year-6/units/evolution-and-inheritance/lessons")] },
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
  summary:
    "ISEB Common Entrance at 13+, scholarship papers, and the Key Stage 3 maths and science that lead into GCSE.",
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
        },
        drFrost,
        { ...ukmt, note: "Junior Mathematical Challenge and Olympiad papers: the best scholarship stretch." },
        { ...nrich, url: "https://nrich.maths.org/" },
      ],
      topics: [
        { name: "Number", focus: "Fractions, decimals, percentages, indices, standard form, primes and HCF/LCM." },
        { name: "Calculation and estimation", focus: "Efficient written methods, rounding, bounds and checking answers." },
        { name: "Ratio and proportion", focus: "Ratio, direct and inverse proportion, percentage change, speed." },
        { name: "Algebra", focus: "Expressions, equations, inequalities, sequences, formulae and straight-line graphs." },
        { name: "Geometry and measures", focus: "Angles and polygons, area and volume, circles, constructions, Pythagoras for extension." },
        { name: "Transformations", focus: "Reflection, rotation, translation and enlargement." },
        { name: "Probability", focus: "Outcomes, sample spaces and relative frequency." },
        { name: "Statistics", focus: "Averages and range, charts, scatter graphs and interpreting data." },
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
        {
          name: "Isaac Science",
          url: "https://isaacscience.org/",
          by: "University of Cambridge",
          note: "Free self-marking physics problems; the early levels suit strong KS3 pupils.",
          kind: "questions",
          cost: "free",
        },
      ],
      topics: [
        { name: "Biology: cells and organisms", focus: "Cells, tissues, organ systems, nutrition, respiration and photosynthesis." },
        { name: "Biology: ecology and inheritance", focus: "Food webs, adaptation, variation and classification." },
        { name: "Chemistry: particles and materials", focus: "States of matter, separation techniques, elements, compounds and mixtures." },
        { name: "Chemistry: reactions", focus: "Acids and alkalis, metals and reactivity, word and symbol equations." },
        { name: "Physics: forces and motion", focus: "Speed, forces, pressure and moments.", links: [phet("Forces and Motion: Basics", "forces-and-motion-basics", "Net force and acceleration."), phet("Balancing Act", "balancing-act", "Moments.")] },
        { name: "Physics: energy and electricity", focus: "Energy stores and transfers, circuits, current and voltage.", links: [phet("Circuit Construction Kit", "circuit-construction-kit-dc", "Series and parallel circuits.")] },
        { name: "Physics: waves and space", focus: "Light, sound and the solar system.", links: [phet("Sound Waves", "sound-waves", "Frequency and amplitude."), phet("Bending Light", "bending-light", "Refraction.")] },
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
  summary: "GCSE and IGCSE maths and sciences: exam-board-specific notes, topic questions and past papers.",
  overview: [
    "Almost everything at GCSE is exam-board specific, so the first job is to know the board and tier: Edexcel, AQA, OCR or an IGCSE.",
    "The routine that worked best for me was concise notes for each topic, then topic questions, then full past papers under time.",
  ],
  howToUse: [
    "Learn a topic from the notes, then do topic questions straight away while it is fresh.",
    "Keep a list of every question you get wrong and redo it a week later.",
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
        { name: "Corbettmaths", url: "https://corbettmaths.com/contents/", note: "Videos, practice questions and the famous 5-a-day for every topic.", kind: "questions", cost: "free" },
        { name: "Maths Genie", url: "https://www.mathsgenie.co.uk/", note: "Exam questions sorted by topic and grade, with video solutions.", kind: "questions", cost: "free" },
        drFrost,
        pmt("maths-revision/", "Past papers and topic questions for every board."),
        { ...ukmt, note: "Intermediate Challenge papers: brilliant for grade 9 problem-solving." },
      ],
      topics: [
        { name: "Number", focus: "Fractions, surds, indices, standard form, bounds and recurring decimals." },
        { name: "Algebra", focus: "Manipulation, quadratics, simultaneous equations, functions, inequalities and proof." },
        { name: "Graphs", focus: "Straight lines, quadratics, cubics, gradients and areas under graphs, transformations." },
        { name: "Ratio, proportion and rates", focus: "Direct and inverse proportion, compound measures and growth and decay." },
        { name: "Geometry and measures", focus: "Circle theorems, trigonometry, Pythagoras in 3D, vectors and similarity." },
        { name: "Probability", focus: "Tree diagrams, Venn diagrams and conditional probability." },
        { name: "Statistics", focus: "Cumulative frequency, box plots and histograms." },
      ],
    },
    {
      id: "physics",
      name: "Physics",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Physics marks come from equations used carefully with units, and from explanations written in the examiner's language.",
      core: [
        saveMyExams("gcse/physics/", "Notes, topic questions and past papers by board. My main notes at GCSE.", true),
        pmt("physics-revision/", "Past papers, notes and flashcards by board."),
        { name: "Isaac Science", url: "https://isaacscience.org/", by: "University of Cambridge", note: "Free problems that go beyond the textbook.", kind: "questions", cost: "free" },
        { name: "Cognito", url: "https://cognitoedu.org/", note: "Short, clear video lessons with questions for each topic.", kind: "video", cost: "free" },
        { name: "Seneca", url: "https://senecalearning.com/en-GB/", note: "Spaced-repetition revision courses for every board.", kind: "platform", cost: "freemium" },
      ],
      topics: [
        { name: "Forces and motion", focus: "Kinematics, Newton's laws, momentum and stopping distances.", links: [phet("Forces and Motion: Basics", "forces-and-motion-basics", "Newton's second law.")] },
        { name: "Energy", focus: "Stores, transfers, efficiency, power and specific heat capacity.", links: [phet("Energy Skate Park: Basics", "energy-skate-park-basics", "Kinetic and potential energy.")] },
        { name: "Electricity", focus: "Circuits, resistance, I–V graphs, power and mains electricity.", links: [phet("Circuit Construction Kit", "circuit-construction-kit-dc", "Build and measure circuits.")] },
        { name: "Waves", focus: "Wave properties, the electromagnetic spectrum, reflection and refraction.", links: [phet("Bending Light", "bending-light", "Snell's law in action.")] },
        { name: "Particle model and pressure", focus: "Density, changes of state, gas pressure and fluid pressure.", links: [phet("Density", "density", "Mass, volume and floating.")] },
        { name: "Magnetism and electromagnetism", focus: "Fields, the motor effect, induction and transformers." },
        { name: "Atomic and nuclear physics", focus: "Atomic structure, radioactive decay, half-life and nuclear energy." },
        { name: "Space", focus: "The solar system, orbits, the life cycle of stars and red-shift.", links: [phet("Gravity and Orbits", "gravity-and-orbits", "Orbital motion.")] },
      ],
    },
    {
      id: "chemistry",
      name: "Chemistry",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Chemistry rewards precise definitions and confident calculations, so learn both together.",
      core: [
        saveMyExams("gcse/chemistry/", "Notes, topic questions and past papers by board.", true),
        pmt("chemistry-revision/", "Past papers and revision notes."),
        { name: "Cognito", url: "https://cognitoedu.org/", note: "Video lessons and questions.", kind: "video", cost: "free" },
      ],
      topics: [
        { name: "Atomic structure and the periodic table", focus: "Electron configuration, isotopes and group trends." },
        { name: "Bonding and structure", focus: "Ionic, covalent and metallic bonding and their properties.", links: [phet("States of Matter: Basics", "states-of-matter-basics", "Particles in solids, liquids and gases.")] },
        { name: "Quantitative chemistry", focus: "Moles, reacting masses, concentration and gas volumes." },
        { name: "Chemical changes", focus: "Acids, salts, reactivity and electrolysis." },
        { name: "Energy and rates", focus: "Exothermic and endothermic reactions, rates and equilibrium." },
        { name: "Organic chemistry", focus: "Alkanes, alkenes, alcohols, carboxylic acids and polymers." },
        { name: "Chemical analysis", focus: "Tests for ions and gases, chromatography." },
      ],
    },
    {
      id: "biology",
      name: "Biology",
      board: "Edexcel IGCSE · AQA · OCR",
      intro: "Biology is long, so steady spaced revision beats cramming here more than anywhere.",
      core: [
        saveMyExams("gcse/biology/", "Notes, topic questions and past papers by board.", true),
        pmt("biology-revision/", "Past papers and revision notes."),
        { name: "Seneca", url: "https://senecalearning.com/en-GB/", note: "Good for spaced recall of facts.", kind: "platform", cost: "freemium" },
      ],
      topics: [
        { name: "Cells and transport", focus: "Cell structure, microscopy, diffusion, osmosis and active transport." },
        { name: "Organisation and nutrition", focus: "Enzymes, digestion, the heart and lungs, plant tissues." },
        { name: "Infection and response", focus: "Pathogens, the immune system and vaccination." },
        { name: "Bioenergetics", focus: "Photosynthesis and respiration." },
        { name: "Homeostasis and response", focus: "The nervous system, hormones and control of blood glucose." },
        { name: "Inheritance and evolution", focus: "DNA, genetic crosses, variation and natural selection." },
        { name: "Ecology", focus: "Ecosystems, cycles and human impact." },
      ],
    },
  ],
};

/* A-Level ---------------------------------------------------------------- */

const aLevel: Level = {
  id: "a-level",
  name: "A-Level",
  tag: "A-Level",
  ages: "Years 12–13 · ages 16–18",
  summary:
    "A-Level Maths, Further Maths, Physics and Economics, plus university admissions tests. The resources I used for my own A*s.",
  overview: [
    "At A-Level the difference between an A and an A* is usually unfamiliar, multi-step problems. Understanding beats memorising.",
    "These lists start with the resources I relied on myself, then the best of the rest.",
  ],
  howToUse: [
    "Use the textbook or notes to learn, a question bank to practise, and past papers to finish.",
    "Mark past papers strictly with the mark scheme and read the examiner reports: they show exactly where marks go.",
    "For top grades, add problems from outside the specification: Isaac Science, UKMT, and admissions-test papers.",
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
        saveMyExams("a-level/maths/", "Notes, topic questions and past papers by board."),
        pmt("maths-revision/", "Past papers, solution banks and topic questions."),
        drFrost,
        { name: "ExamSolutions", url: "https://www.examsolutions.net/", note: "Video walk-throughs of past-paper questions.", kind: "video", cost: "free" },
        { name: "MadAsMaths", url: "https://madasmaths.com/", note: "Huge collections of harder practice papers and booklets.", kind: "questions", cost: "free" },
      ],
      topics: [
        { name: "Proof and algebra", focus: "Proof by contradiction, partial fractions, functions and modulus." },
        { name: "Coordinate geometry", focus: "Circles, parametric equations." },
        { name: "Sequences and series", focus: "Arithmetic and geometric series, binomial expansion." },
        { name: "Trigonometry", focus: "Radians, identities, compound angles and harmonic form." },
        { name: "Exponentials and logarithms", focus: "Laws of logs, modelling and linearising data." },
        { name: "Differentiation", focus: "Chain, product and quotient rules, implicit and parametric differentiation." },
        { name: "Integration", focus: "Substitution, by parts, partial fractions and differential equations." },
        { name: "Numerical methods", focus: "Root finding, Newton–Raphson and the trapezium rule." },
        { name: "Vectors", focus: "Vectors in 3D and their applications." },
        { name: "Statistics", focus: "Distributions, hypothesis testing and the large data set.", links: [phet("Plinko Probability", "plinko-probability", "Binomial distributions appearing.")] },
        { name: "Mechanics", focus: "Kinematics, forces, moments and projectiles.", links: [phet("Projectile Motion", "projectile-motion", "Test your projectile equations.")] },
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
        saveMyExams("a-level/further-maths/ocr/a", "Notes and questions for OCR Further Maths A."),
        pmt("maths-revision/", "Past papers and solution banks."),
        { name: "MadAsMaths", url: "https://madasmaths.com/", note: "Large sets of harder further-pure questions.", kind: "questions", cost: "free" },
      ],
      topics: [
        { name: "Complex numbers", focus: "Argand diagrams, loci, de Moivre and roots of unity." },
        { name: "Matrices", focus: "Transformations, determinants, inverses and invariant lines." },
        { name: "Further vectors", focus: "Lines and planes, scalar and vector products." },
        { name: "Series and induction", focus: "Summation, method of differences and proof by induction." },
        { name: "Further calculus", focus: "Volumes of revolution, improper integrals, Maclaurin series." },
        { name: "Polar coordinates and hyperbolics", focus: "Curves, areas and hyperbolic functions." },
        { name: "Differential equations", focus: "First and second order, simple harmonic motion and damping." },
        { name: "Further statistics and mechanics", focus: "The options: distributions and tests, or momentum, energy and circular motion.", links: [phet("Pendulum Lab", "pendulum-lab", "Simple harmonic motion.")] },
      ],
    },
    {
      id: "physics",
      name: "Physics",
      board: "Eduqas A420",
      intro: "Physics past papers are the best teacher: the same ideas return in new forms year after year.",
      core: [
        { name: "Eduqas past papers", url: "https://eduqas.co.uk/qualifications/physics-asa-level", by: "Eduqas", note: "Past papers and mark schemes. These and my school notes were what I mostly used.", kind: "past papers", cost: "free", myPick: true },
        pmt("physics-revision/", "Eduqas papers by component, plus notes and flashcards."),
        saveMyExams("a-level/physics/wjec-eduqas/", "Notes, topic questions and past papers for Eduqas."),
        { name: "Isaac Science (A-Level)", url: "https://isaacscience.org/physics/a_level", by: "University of Cambridge", note: "The best free problem-solving practice for A-Level physics.", kind: "questions", cost: "free" },
        { name: "Physics Online", url: "https://www.physicsonline.com", note: "Clear video lessons for every topic.", kind: "video", cost: "freemium" },
      ],
      topics: [
        { name: "Newtonian physics", focus: "Kinematics, dynamics, momentum, energy and circular motion.", links: [phet("Projectile Motion", "projectile-motion", "Kinematics.")] },
        { name: "Oscillations and thermal physics", focus: "SHM, ideal gases and the kinetic theory.", links: [phet("Masses and Springs", "masses-and-springs-basics", "Oscillating systems.")] },
        { name: "Electricity", focus: "Circuits, internal resistance, capacitance and potential dividers.", links: [phet("Circuit Construction Kit", "circuit-construction-kit-dc", "Model circuits quickly.")] },
        { name: "Fields", focus: "Gravitational, electric and magnetic fields; electromagnetic induction." },
        { name: "Waves and light", focus: "Interference, diffraction, refraction and the photoelectric effect.", links: [phet("Bending Light", "bending-light", "Refraction and total internal reflection.")] },
        { name: "Nuclear and particle physics", focus: "Radioactivity, nuclear energy and the standard model." },
        { name: "Astrophysics and options", focus: "Stars, cosmology and the chosen option." },
        { name: "Practical skills", focus: "Uncertainties, graphs and the required practicals." },
      ],
    },
    {
      id: "economics",
      name: "Economics",
      board: "Edexcel A 9EC0",
      intro: "Top marks come from clear chains of analysis and real evaluation, not from more content.",
      core: [
        { name: "Expert Tuition", url: "https://expert-tuition.co.uk/exam-past-papers/a-level-economics/", note: "Past-paper questions sorted by topic with mark schemes. My most-used economics resource.", kind: "past papers", cost: "free", myPick: true },
        { name: "tutor2u", url: "https://tutor2u.net/economics/collections/study-notes-for-edexcel-economics", note: "Study notes for every Edexcel topic, plus excellent diagrams.", kind: "notes", cost: "freemium" },
        saveMyExams("a-level/economics-a/edexcel/17/revision-notes", "Concise notes for Edexcel Economics A."),
        { name: "Physics & Maths Tutor", url: "https://www.physicsandmathstutor.com/economics-revision/a-level-edexcel-a/", note: "Past papers and notes for Edexcel A.", kind: "past papers", cost: "free" },
        { name: "EconplusDal", url: "https://www.youtube.com/@EconplusDal", note: "Short videos on every topic and on exam technique.", kind: "video", cost: "free" },
      ],
      topics: [
        { name: "Theme 1: markets and market failure", focus: "Demand and supply, elasticities, externalities and government intervention." },
        { name: "Theme 2: the UK economy", focus: "AD/AS, growth, inflation, unemployment and policy." },
        { name: "Theme 3: business behaviour and labour markets", focus: "Costs and revenues, market structures, contestability and wages." },
        { name: "Theme 4: a global perspective", focus: "Trade, development, the financial sector and the role of the state." },
        { name: "Essay technique", focus: "Knowledge, application, analysis and evaluation in every paragraph." },
      ],
    },
    {
      id: "admissions",
      name: "University admissions tests",
      board: "TMUA · TSA · STEP",
      intro: "For Oxbridge and other competitive courses. I took the TMUA for Cambridge Economics.",
      core: [
        { name: "TMUA official preparation", url: "https://esat-tmua.ac.uk/prepare", by: "UAT-UK", note: "Specimen papers, past papers with worked answers, and the logic and proof guide.", kind: "official", cost: "free", myPick: true },
        { ...ukmt, note: "Senior Challenge papers: good warm-up for TMUA-style thinking." },
        { name: "STEP Support Programme", url: "https://maths.org/step/", by: "University of Cambridge", note: "Structured preparation for STEP and harder problem-solving.", kind: "questions", cost: "free" },
      ],
      topics: [
        { name: "TMUA Paper 1", focus: "Applying A-Level pure maths quickly, without a calculator." },
        { name: "TMUA Paper 2", focus: "Logic, proof and spotting errors in mathematical arguments." },
        { name: "TSA", focus: "Critical thinking and problem solving for Oxford economics courses." },
      ],
    },
  ],
};

export const levels: Level[] = [elevenPlus, thirteenPlus, gcse, aLevel];

export function getLevel(id: string): Level | undefined {
  return levels.find((level) => level.id === id);
}
