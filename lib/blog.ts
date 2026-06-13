import type { ArticleBlock } from "./news";

/* ============================================================
   The Nimalthas Blog publishing system.

   One major essay every Friday, 07:00 Pacific. Essays are written
   ahead of time and sit in the queue until their publishDate.

   Publish modes:
   - draft:      never appears publicly
   - scheduled:  appears when now >= publishDate
   - published:  always appears publicly
   - instant:    appears immediately, bypassing the Friday schedule
                 (for urgent industry topics; set emergencyPublish)

   Visibility is evaluated at render time. The blog routes use ISR
   (revalidate) so scheduled essays go live on time without a
   redeploy.

   Read times are computed from actual body length, not invented.
   ============================================================ */

export type PublishMode = "draft" | "scheduled" | "published" | "instant";

export type BlogArticle = {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  /** computed from body word count; do not set manually */
  readTime: string;
  status: "Draft" | "Scheduled" | "Published";
  createdAt: string;
  /** ISO datetime with offset; 07:00 Pacific on a Friday */
  publishDate: string | null;
  publishMode: PublishMode;
  queueOrder: number;
  featured?: boolean;
  emergencyPublish?: boolean;
  body: ArticleBlock[];
};

type BlogArticleInput = Omit<BlogArticle, "readTime">;

const WORDS_PER_MINUTE = 210;

function computeReadTime(body: ArticleBlock[]): string {
  const words = body.reduce((sum, block) => {
    if (block.type === "list") {
      return sum + block.items.join(" ").split(/\s+/).length;
    }
    if (block.type === "image") return sum;
    return sum + block.text.split(/\s+/).length;
  }, 0);
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min`;
}

/* ---------- visibility ---------- */

export function isLive(article: BlogArticle, now: Date = new Date()): boolean {
  switch (article.publishMode) {
    case "draft":
      return false;
    case "published":
    case "instant":
      return true;
    case "scheduled":
      return article.publishDate !== null && now >= new Date(article.publishDate);
  }
}

export function getLiveArticles(now: Date = new Date()): BlogArticle[] {
  return blog
    .filter((a) => isLive(a, now))
    .sort((a, b) =>
      (b.publishDate ?? b.createdAt).localeCompare(a.publishDate ?? a.createdAt)
    );
}

/** Scheduled essays the publication has already committed to. */
export function getUpcoming(now: Date = new Date()): BlogArticle[] {
  return blog
    .filter((a) => a.publishMode === "scheduled" && !isLive(a, now))
    .sort((a, b) => (a.publishDate ?? "").localeCompare(b.publishDate ?? ""));
}

export function getBlogArticle(slug: string): BlogArticle | undefined {
  return blog.find((a) => a.slug === slug);
}

export function formatPublishDate(
  iso: string | null,
  withWeekday = false
): string {
  if (!iso) return "Unscheduled";
  return new Date(iso).toLocaleDateString("en-US", {
    timeZone: "America/Los_Angeles",
    ...(withWeekday ? { weekday: "long" as const } : {}),
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/* ====================================================================
   THE QUEUE
   ==================================================================== */

const articles: BlogArticleInput[] = [
  /* ------------------------------------------------------------------
     ESSAY 01 · publishes Friday, June 12, 2026 · 07:00 Pacific
     ------------------------------------------------------------------ */
  {
    title: "What Is Color Clipping and Why Does It Ruin Images?",
    slug: "what-is-color-clipping-and-why-does-it-ruin-images",
    category: "Color Science",
    excerpt:
      "When a color channel hits its ceiling, detail disappears quietly. Why clipping happens, how to recognize it, and why preserving color data matters more than most creators realize.",
    status: "Scheduled",
    createdAt: "2026-06-08",
    publishDate: "2026-06-12T07:00:00-07:00",
    publishMode: "scheduled",
    queueOrder: 1,
    featured: true,
    body: [
      {
        type: "lead",
        text: "Some image problems announce themselves. A missed focus, a crooked horizon, a face caught mid-blink. Clipping is not one of them. Clipping is quiet. It takes the most vivid parts of your image, the sunset, the neon sign, the stage light, and hollows them out while everything still looks fine at a glance. Then you start editing, and nothing in that region responds.",
      },
      { type: "h2", text: "What clipping actually is" },
      {
        type: "p",
        text: "A digital image stores color as three channels: red, green, and blue. Each channel has a ceiling, a maximum value it can record. Think of three buckets filling with light. While a bucket has room, every bit of light landing in it is measured and remembered. The moment it overflows, the measuring stops. The camera does not record 'very, very red.' It records 'maximum red,' and everything beyond that point is thrown away.",
      },
      {
        type: "p",
        text: "That is clipping. It is not a visual effect layered onto your image. It is the absence of information. Whatever subtlety existed in that part of the scene, the gradient inside a sunset, the texture inside a bright sky, simply was not written down. And what was never recorded can never be fully recovered.",
      },
      { type: "h2", text: "Exposure clipping and color clipping are not the same problem" },
      {
        type: "p",
        text: "Most creators know exposure clipping. Overexpose a shot and the bright areas blow out to pure white. All three channels hit their ceiling together, the highlight warning blinks, and you see the damage immediately.",
      },
      {
        type: "p",
        text: "Color clipping is sneakier. Only one channel maxes out while the other two stay comfortable. The image does not look too bright, so nothing warns you. But in that region, one third of your color information is gone. A deep red rose keeps its shape and its brightness, yet every petal reads as the same flat, waxy red. The detail lived in the red channel, and the red channel stopped listening.",
      },
      { type: "h2", text: "Why it always seems to happen in the same places" },
      {
        type: "list",
        items: [
          "Skies and sunsets, where the blue or red channel saturates long before the scene looks bright",
          "LED lighting, which is often nearly pure single-channel color by design",
          "Neon signs, intense and narrow in color, exactly what a sensor struggles to hold",
          "Skin under colored light, at concerts and events, where red channels overflow on faces",
          "Stage and club photography in general, where vivid lighting is the whole point",
        ],
      },
      {
        type: "p",
        text: "The pattern behind all of these is the same: a strongly saturated light source pushes one channel toward its ceiling far ahead of the others. The most colorful parts of a scene, the parts you photographed it for, are precisely the parts most likely to clip.",
      },
      { type: "h2", text: "Compression makes everything worse" },
      {
        type: "p",
        text: "A camera sensor measures light with enormous precision, but a standard JPG keeps only a fraction of it. Compressed formats round thousands of distinct color values down to a much smaller set, and they round most aggressively in exactly the areas where clipping lives: the brightest, most saturated regions. So a compressed file arrives at your editor already standing close to the cliff edge. One modest push on saturation or exposure, and regions that were nearly clipped become fully clipped, inside your software rather than inside your camera.",
      },
      { type: "h2", text: "Why RAW gives you room" },
      {
        type: "p",
        text: "This is the practical case for RAW workflows, stripped of the jargon. A RAW file keeps the sensor's full measurement, including values brighter and more saturated than a screen can show. That extra range acts as a cushion. A highlight that looks blown in the preview often still has real data behind it, and a good RAW pipeline can fold that data back into visible range. The sunset gets its gradient back. The sky keeps its texture. None of that is invention; it is recovery of information that was there all along.",
      },
      { type: "h2", text: "Protecting the image before the grade" },
      {
        type: "p",
        text: "The deeper lesson, and the direction serious imaging software has been moving for years, is that color data should be protected before creative work begins, not patched up afterwards. Once a grade pushes a channel through its ceiling, every adjustment after that is working with damaged material. So modern pipelines watch the edges. Instead of letting values slam into a hard wall, they roll the brightest, most saturated regions off gently, the way film used to, holding gradients together where digital used to shear them apart.",
      },
      {
        type: "p",
        text: "This is one of the quiet obsessions behind Chroma Beta 2. The pipeline is built to preserve color integrity end to end, and its Color Anti-Clipper exists for exactly the failure described in this essay: it watches each channel as it approaches the ceiling and bends the response curve before detail is lost. You should not need to think about any of this while editing. The image should simply hold together, no matter how hard you push the color.",
      },
      {
        type: "quote",
        text: "Clipping is not a look. It is missing information. The best place to fix it is before it happens.",
      },
    ],
  },

  /* ------------------------------------------------------------------
     ESSAY 02 · publishes Friday, June 19, 2026 · 07:00 Pacific
     ------------------------------------------------------------------ */
  {
    title: "How Professionals Lose Time Before the Creative Work Even Starts",
    slug: "how-professionals-lose-time-before-the-creative-work-even-starts",
    category: "Creator Workflow",
    excerpt:
      "Most editing time is spent before the creative decisions even begin. The hidden workflow costs slowing down modern photographers and filmmakers.",
    status: "Scheduled",
    createdAt: "2026-06-09",
    publishDate: "2026-06-19T07:00:00-07:00",
    publishMode: "scheduled",
    queueOrder: 2,
    body: [
      {
        type: "lead",
        text: "Ask a photographer what they love about the work and they will tell you about light, about people, about the frame coming together. Ask them what is wearing them down and the answer is almost never the creative part. It is everything that stands in front of it.",
      },
      { type: "h2", text: "The hours nobody talks about" },
      {
        type: "p",
        text: "A wedding photographer comes home with three thousand frames. Before a single creative decision gets made, those files have to come off the cards, get backed up, get organized into something navigable, and survive a culling pass that throws most of them away. Culling alone is hours of clicking through near-identical frames, comparing blinks and micro-expressions, keeping eighty images out of a thousand. It demands full attention and produces nothing you can show anyone.",
      },
      {
        type: "p",
        text: "Then comes the correction pass. The light changed all day, so exposures have to be matched across the set. White balance drifted from ceremony to reception, so color has to be pulled back to neutral, frame after frame. Edits get synced across sequences, then half of them need individual fixes anyway. None of this is grading. None of it is style. It is maintenance, performed on every job, forever.",
      },
      { type: "h2", text: "Repetition is not craft" },
      {
        type: "p",
        text: "There is a romantic idea that all this grinding is part of the craft. Some of it is. Learning to see a bad frame quickly, developing taste about what to keep, that is real skill. But applying the same exposure correction for the four hundredth time is not craft. It is muscle memory standing in for a tool that should exist. The skill was in knowing the fix. The repetition is just labor.",
      },
      {
        type: "p",
        text: "And the labor compounds. Filmmakers know the same arithmetic: footage has to be offloaded, transcoded, organized, and synced before color even enters the conversation. Freelancers feel it doubly, because every unpaid hour of preparation comes out of the same week that has to fit shooting, client work, and a life.",
      },
      { type: "h2", text: "What the friction actually costs" },
      {
        type: "p",
        text: "The obvious cost is time. The real cost is momentum. Creative work runs on a kind of charge. You come back from a shoot full of intent; you know which images matter and what they should feel like. Every hour of importing and culling and correcting drains that charge. By the time the creative work finally starts, many creators are editing tired, on autopilot, a week later, when the feeling of the shoot has gone cold.",
      },
      {
        type: "p",
        text: "This is where burnout in this field actually comes from. Not from making images. From the growing pile of sets waiting for the boring part to be done. Delivery pressure makes it sharper: clients now expect previews in days, sometimes hours. The window between shooting and delivering keeps shrinking, and the technical overhead inside that window has barely moved.",
      },
      { type: "h2", text: "What tools owe creators" },
      {
        type: "p",
        text: "The answer is not software that makes the images for you. Creators do not want their taste outsourced; the taste is the job. The answer is software that takes the repetitive layer seriously: the matching, the balancing, the syncing, the thousand identical decisions that have one correct answer anyway, and handles them well enough that you arrive at the creative decisions with your energy intact.",
      },
      {
        type: "p",
        text: "That is a simple test for any tool that calls itself intelligent: after it acts, do you have more control over the final image, or less? Did it hand you a finished verdict, or a strong starting point you can push in any direction?",
      },
      {
        type: "p",
        text: "It is also, plainly, the belief Chroma is built on. We started with the unglamorous parts of editing on purpose, because that is where professional time actually goes. The grade belongs to the creator. The hours in front of it should not.",
      },
      {
        type: "quote",
        text: "Protect the energy a creator brings back from the shoot. That is what a workflow tool is for.",
      },
    ],
  },

  /* ------------------------------------------------------------------
     THE DRAFT QUEUE · written ahead, hidden until scheduled
     ------------------------------------------------------------------ */
  {
    title: "What Is Computational RAW?",
    slug: "what-is-computational-raw",
    category: "RAW Editing",
    excerpt:
      "RAW development used to mean sliders and patience. A new generation of tools treats the RAW file as a question the software helps you answer, without taking the answer away from you.",
    status: "Draft",
    createdAt: "2026-05-20",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 3,
    body: [],
  },
  {
    title: "Why RAW Photos Look Flat Before Editing",
    slug: "why-raw-photos-look-flat",
    category: "RAW Editing",
    excerpt:
      "A RAW file isn't an image. It's a record of light. Understanding why it looks grey and lifeless is the first step to grading it with intent.",
    status: "Draft",
    createdAt: "2026-05-20",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 4,
    body: [],
  },
  {
    title: "What Makes a Color Grade Feel Cinematic?",
    slug: "what-makes-a-grade-feel-cinematic",
    category: "Color Science",
    excerpt:
      "It isn't teal and orange. Cinematic color is about controlled contrast, protected skin tones, and a palette that serves the story of the frame.",
    status: "Draft",
    createdAt: "2026-05-21",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 5,
    body: [],
  },
  {
    title: "Why AI Editing Should Assist Creators, Not Replace Them",
    slug: "ai-should-assist-not-replace",
    category: "AI Imaging",
    excerpt:
      "The most useful intelligent tools don't finish the image for you. They remove the repetitive work that stands between you and the creative decisions.",
    status: "Draft",
    createdAt: "2026-05-22",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 6,
    body: [],
  },
  {
    title: "The Problem With One-Click Filters",
    slug: "the-problem-with-one-click-filters",
    category: "Creator Workflow",
    excerpt:
      "Filters apply the same answer to every image. A grade should start from what the image actually contains: its light, its range, its subject.",
    status: "Draft",
    createdAt: "2026-05-23",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 7,
    body: [],
  },
  {
    title: "Why Instant Color Grading Is Harder Than It Looks",
    slug: "instant-grading-is-harder-than-it-looks",
    category: "Chroma Development",
    excerpt:
      "A grade that works on one image breaks on the next. Building a system that proposes a believable starting point for any frame is a genuinely hard problem.",
    status: "Draft",
    createdAt: "2026-05-24",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 8,
    body: [],
  },
  {
    title: "The Difference Between Color Correction and Color Grading",
    slug: "correction-vs-grading",
    category: "Color Science",
    excerpt:
      "Correction makes an image accurate. Grading makes it yours. Confusing the two is why so many edits stall at 'technically fine'.",
    status: "Draft",
    createdAt: "2026-05-25",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 9,
    body: [],
  },
  {
    title: "Building Chroma: Why We Started With Smart Grade",
    slug: "building-chroma-smart-grade-first",
    category: "Behind the Build",
    excerpt:
      "Every editing tool has a hundred features. We started with one question: what would save creators the most time without taking away control?",
    status: "Draft",
    createdAt: "2026-05-26",
    publishDate: null,
    publishMode: "draft",
    queueOrder: 10,
    body: [],
  },
];

export const blog: BlogArticle[] = articles.map((a) => ({
  ...a,
  readTime: computeReadTime(a.body),
}));

export const blogCategories = [
  "All",
  "Color Science",
  "RAW Editing",
  "AI Imaging",
  "Creator Workflow",
  "Photography Tech",
  "Filmmaking Tech",
  "Chroma Development",
  "Behind the Build",
];
