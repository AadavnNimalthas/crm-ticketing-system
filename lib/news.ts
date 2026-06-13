/* The Chroma development journal. Each article is structured data so new
   posts can be added by appending to this file; no layout work required.
   Articles are ordered newest first. */

export type ArticleBlock =
  | { type: "lead"; text: string }
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "image"; src: string; alt: string; caption?: string };

export type NewsStatus = "In Development" | "Released" | "Noted" | "Announced";

export type NewsArticle = {
  slug: string;
  title: string;
  date: string;
  status: NewsStatus;
  tags: string[];
  excerpt: string;
  hero: { src: string; alt: string; caption?: string };
  body: ArticleBlock[];
};

export const statusTone: Record<NewsStatus, "chroma" | "green" | "accent" | "dim"> = {
  "In Development": "chroma",
  Released: "green",
  Announced: "accent",
  Noted: "dim",
};

export const news: NewsArticle[] = [
  /* ------------------------------------------------------------------ */
  {
    slug: "chroma-beta-2-development",
    title: "Chroma Beta 2 Development",
    date: "June 2026",
    status: "In Development",
    tags: ["Chroma", "Beta", "Development"],
    excerpt:
      "Refining Chroma's image pipeline, color science, and AI-assisted workflow systems ahead of future testing phases.",
    hero: {
      src: "/news/news-1.jpg",
      alt: "The current Chroma editing interface with an image open, tone curve, and grading controls",
      caption: "An internal Beta 2 development build: the editing surface, tone curve, and grading controls taking shape.",
    },
    body: [
      {
        type: "lead",
        text: "Beta 2 is where Chroma starts to feel like the application we set out to build. The foundation from Beta 1 is holding, and the work now is refinement: cleaner color, a stronger RAW pipeline, and an interface that stays out of the way.",
      },
      {
        type: "p",
        text: "Beta 1 remains the current public build while this work lands. What you see here comes from internal Beta 2 development builds, not mockups. This is the application we work in every day, and it is the direction the whole site reflects.",
      },
      { type: "h2", text: "What is changing" },
      {
        type: "list",
        items: [
          "Improved RAW rendering, with cleaner demosaicing and more faithful highlight behavior",
          "Smart Grade refinements for more accurate, more consistent starting points",
          "Better color science across the pipeline, including the new Color Anti-Clipper",
          "Stability improvements throughout the editing session",
          "Workflow optimizations that remove steps between opening a file and exporting it",
          "Batch editing progress, building toward graded sets rather than graded singles",
          "UI polish: quieter panels, tighter spacing, more predictable controls",
          "Performance improvements in preview rendering and export",
        ],
      },
      { type: "h2", text: "Where it stands" },
      {
        type: "p",
        text: "The honest status: in active development, and moving well. Some of this list is already running in internal builds. Some of it is still being torn apart and rebuilt until it behaves the way a grading tool should. That is what a beta period is for.",
      },
      {
        type: "image",
        src: "/news/news-7.jpg",
        alt: "A truck on a dark showroom floor, graded in Chroma",
        caption: "Beta 2 pipeline output. Low light, mixed sources, and highlights that hold together.",
      },
      {
        type: "p",
        text: "Beta 2 will move into wider testing when it earns it. If you want to be part of that phase, beta inquiries are open through the contact page.",
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    slug: "chroma-beta-1-development-update",
    title: "Chroma Beta 1 Development Update",
    date: "June 2026",
    status: "Released",
    tags: ["Chroma", "Beta", "Development"],
    excerpt:
      "The first public beta milestone introducing the foundation of Chroma's editing pipeline and UI systems.",
    hero: {
      src: "/news/news-6.jpg",
      alt: "Before and after comparison of a classic race car, graded in an early Chroma build",
      caption: "An early pipeline test: flat capture on the left, first-generation grade on the right.",
    },
    body: [
      {
        type: "lead",
        text: "Beta 1 was the first version of Chroma that left our machines. It was rough in places, and it was supposed to be. The goal was to prove the foundation: open an image, grade it intelligently, refine it by hand, export it.",
      },
      { type: "h2", text: "What Beta 1 established" },
      {
        type: "list",
        items: [
          "The first working UI systems: the editing surface, panels, and adjustment controls",
          "Smart Grade in its first usable form, producing real starting points on real images",
          "The core editing pipeline, non-destructive from the start",
          "Early RAW support work, laying ground for the deeper pipeline now in Beta 2",
          "First rounds of performance work on preview rendering",
        ],
      },
      { type: "h2", text: "What testing told us" },
      {
        type: "p",
        text: "Early testers were generous and blunt, which is the most useful combination. Smart Grade impressed on some images and missed on others, and the misses taught us more than the hits. The interface had the right shape but too much friction. Exports were dependable; speed was not always.",
      },
      {
        type: "p",
        text: "Beta 1 is still the current public build, and plenty of it is being reworked in the Beta 2 cycle. That was always the plan. It was a foundation release, and the foundation held. Everything now in development builds directly on what this milestone proved.",
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    slug: "inside-chromas-smart-grade-system",
    title: "Inside Chroma's Smart Grade System",
    date: "June 2026",
    status: "Noted",
    tags: ["Smart Grade", "Color Science", "Chroma"],
    excerpt:
      "A closer look into the AI-assisted grading system powering Chroma's editing workflow.",
    hero: {
      src: "/news/news-5.jpg",
      alt: "Before and after comparison of a green sports car, showing a flat capture next to a Smart Grade result",
      caption: "One frame, two states: the flat capture and the Smart Grade starting point.",
    },
    body: [
      {
        type: "lead",
        text: "Every image that comes off a camera asks the same questions. Where should the exposure sit? What should the color feel like? What is this image trying to be? Smart Grade exists to answer those questions quickly, so you can spend your time on the answers that matter.",
      },
      { type: "h2", text: "What it actually does" },
      {
        type: "p",
        text: "When you open an image, Smart Grade reads it: the distribution of light, the balance of color, the character of the scene. From that analysis it builds a grade. Exposure is balanced against what the image contains rather than a fixed target. Color is corrected toward believable, then shaped toward a style that suits the frame.",
      },
      {
        type: "p",
        text: "The result is not a filter. A filter applies the same answer to every image. Smart Grade starts from what each image contains, which is why two very different frames can both come out feeling considered rather than processed.",
      },
      { type: "h2", text: "A starting point, on purpose" },
      {
        type: "p",
        text: "Everything Smart Grade does is non-destructive. Its output lands as ordinary adjustments you can see, change, or throw away. Keep the grade, reshape it, or use it as a reference and go your own direction. The system proposes; you decide.",
      },
      {
        type: "image",
        src: "/news/news-4.jpg",
        alt: "Before and after comparison of an orange sports car at an indoor show",
        caption: "Difficult indoor light. Smart Grade balances exposure and color while keeping the scene believable.",
      },
      { type: "h2", text: "Local, fast, consistent" },
      {
        type: "p",
        text: "Smart Grade runs entirely on your machine. Nothing is uploaded, and nothing waits on a server. That matters for privacy, and it matters for speed: across a large set, fast consistent starting points are the difference between an evening of editing and an hour of it.",
      },
      {
        type: "quote",
        text: "The point was never to grade for you. The point is to get you to the creative decisions faster.",
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    slug: "chroma-community-and-plus-editions",
    title: "Chroma Community & Plus Editions",
    date: "May 2026",
    status: "Announced",
    tags: ["Chroma", "Editions"],
    excerpt:
      "Introducing Community and Plus editions, giving creators flexible access to Chroma's editing tools and AI workflow system.",
    hero: {
      src: "/news/news-3.jpg",
      alt: "Before and after comparison of a red truck at an auto show, flat capture next to a graded result",
      caption: "The same workflow at any level: open, grade, refine, export.",
    },
    body: [
      {
        type: "lead",
        text: "Chroma will ship in two editions. Not a full version and a crippled one: two honest tiers built for two kinds of creators.",
      },
      { type: "h2", text: "Chroma Community" },
      {
        type: "p",
        text: "Community is the entry point, and it is free. It is built for people starting out: shooting on a phone, learning what editing even is, or simply wanting better images without a professional pipeline.",
      },
      {
        type: "list",
        items: [
          "Free access",
          "A beginner-friendly workflow that teaches by doing",
          "JPG and HEIC support, the formats phones actually shoot",
          "The core editing controls, done properly",
          "A lightweight workflow: open, grade, refine, export",
        ],
      },
      { type: "h2", text: "Chroma Plus" },
      {
        type: "p",
        text: "Plus is the full system, built for photographers and filmmakers whose images are their work. It carries the professional pipeline end to end.",
      },
      {
        type: "list",
        items: [
          "Full RAW workflows",
          "16-bit editing throughout the pipeline",
          "The advanced AI toolset, led by Smart Grade",
          "Faster workflows tuned for volume",
          "Batch processing for full shoots",
          "A professional color pipeline with finer creative control",
        ],
      },
      { type: "h2", text: "Who each is for" },
      {
        type: "p",
        text: "If you are curious about editing, start with Community; it asks nothing and teaches a real workflow. If you deliver images to clients, shoot RAW, or grade large sets on deadlines, Plus is built around your week.",
      },
      {
        type: "p",
        text: "Both editions share one philosophy: reduce the friction of editing without taking the image out of the creator's hands.",
      },
    ],
  },
  /* ------------------------------------------------------------------ */
  {
    slug: "introducing-chroma",
    title: "Introducing Chroma",
    date: "May 2026",
    status: "Announced",
    tags: ["Chroma", "Announcement", "Color Science"],
    excerpt:
      "Introducing Chroma: a local-first AI imaging platform designed to speed up creative workflows while preserving artistic control.",
    hero: {
      src: "/news/news-2.jpg",
      alt: "A portrait split down the middle, showing the flat original on one side and the Chroma grade on the other",
      caption: "The idea in one frame: the capture on one side, the image on the other.",
    },
    body: [
      {
        type: "lead",
        text: "Chroma is a local-first, AI-assisted imaging platform from Nimalthas Imaging Enhancers. It exists because of a simple, frustrating truth: most of the time creators spend editing is not creative.",
      },
      { type: "h2", text: "Why we built it" },
      {
        type: "p",
        text: "Talk to any working photographer and you hear the same story. The shoot is the good part. Then come the hours: culling, correcting, balancing, repeating the same technical fixes across hundreds of frames before a single creative decision gets made. The craft is real, but most of that time is friction, not art.",
      },
      {
        type: "p",
        text: "Chroma is our answer. It uses intelligent analysis to handle the repetitive technical layer of editing, and it hands you an image that is already standing, so your time goes into making it yours.",
      },
      { type: "h2", text: "Assistance, not replacement" },
      {
        type: "p",
        text: "We hold a firm line on what the AI in Chroma is for. It proposes; it never imposes. Every automated decision lands as an ordinary, visible, reversible adjustment. There is no locked black-box output and no house style forced onto your work. If you disagree with the machine, you win, instantly.",
      },
      {
        type: "image",
        src: "/news/news-4.jpg",
        alt: "Before and after comparison of an orange sports car, flat capture next to the Chroma grade",
        caption: "An early Smart Grade result. The flat capture on the left, the proposed starting point on the right.",
      },
      { type: "h2", text: "Local-first, by design" },
      {
        type: "p",
        text: "Chroma runs on your machine. Your images are not uploaded to be processed, and your creative work does not live on someone else's server. This is partly about privacy and entirely about respect: your work is yours, including while you edit it.",
      },
      { type: "h2", text: "Where this goes" },
      {
        type: "p",
        text: "Chroma is the first system from Nimalthas Imaging Enhancers, and color is where we chose to start, not where we intend to stop. The longer vision is a small ecosystem of local-first imaging tools that share one belief: creators should spend their time on the final image, not on the steps in front of it.",
      },
      {
        type: "quote",
        text: "Faster workflows. Full creative control. Nothing leaves your machine. That is the whole pitch.",
      },
    ],
  },
];

export function getArticle(slug: string): NewsArticle | undefined {
  return news.find((a) => a.slug === slug);
}
