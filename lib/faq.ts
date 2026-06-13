/* Curated self-service knowledge base + known issues. Static content
   (no DB, no embeddings in Phase 1): a small, high-quality set is faster
   and cheaper to serve and search client-side than a vector index, and
   it stays fully open like the blog and news. Semantic AI search over
   this content is a documented Phase 2 upgrade (docs/SUPPORT.md). */

export type FaqItem = {
  question: string;
  answer: string;
  category: string;
};

export const faqCategories = [
  "All",
  "Chroma Beta",
  "Installation",
  "Editing & Export",
  "Account",
  "Billing",
];

export const faqs: FaqItem[] = [
  {
    category: "Chroma Beta",
    question: "What stage is Chroma at right now?",
    answer:
      "Chroma Beta 1 is the current public build. Beta 2 is in active development, bringing a more accurate Smart Grade, basic RAW support, and the Color Anti-Clipper. Because it's a beta, some features are incomplete and behavior can change between builds.",
  },
  {
    category: "Chroma Beta",
    question: "How do I get beta access?",
    answer:
      "Beta seats open in waves. Open a ticket below with the inquiry type 'Chroma Beta Access', or use the contact page, and we'll respond as capacity opens. Telling us a little about your work helps us prioritize.",
  },
  {
    category: "Chroma Beta",
    question: "I found a bug. What's the most useful way to report it?",
    answer:
      "Open a ticket with the category 'Bug Reports' and include: what you did, what you expected, what happened instead, the file type if relevant (JPG, HEIC, RAW), and your OS. The more precise the steps, the faster we can reproduce and fix it.",
  },
  {
    category: "Installation",
    question: "Which systems does Chroma run on?",
    answer:
      "Chroma is a desktop application built to run locally on your machine. Specific supported OS versions are listed with each beta build. If a build won't launch, open an Installation ticket with your exact OS version and we'll help.",
  },
  {
    category: "Installation",
    question: "The app won't open after installing. What should I check?",
    answer:
      "First, confirm you're on a supported OS version for that build. On macOS, you may need to allow the app in System Settings → Privacy & Security the first time. If it still won't launch, open an Installation ticket with your OS version and any error message you see.",
  },
  {
    category: "Editing & Export",
    question: "Why do my RAW photos look flat before editing?",
    answer:
      "A RAW file is a record of light, not a finished image. It looks flat on purpose so it preserves the most detail for editing. Smart Grade gives you a strong, believable starting point from that data. There's a full explanation on our blog under 'Why RAW Photos Look Flat Before Editing'.",
  },
  {
    category: "Editing & Export",
    question: "My exports look darker than the preview. What's happening?",
    answer:
      "This is usually a color-profile or display mismatch, and it's an area we're actively refining in Beta 2. As a temporary check, compare the export in a color-managed viewer. If it persists, open an 'Editing & Export' ticket with the file type and your OS so we can look into it.",
  },
  {
    category: "Editing & Export",
    question: "What is the Color Anti-Clipper?",
    answer:
      "When a color channel hits its ceiling, detail is lost. The Anti-Clipper watches each channel as it approaches that ceiling and rolls it off smoothly instead of letting it clip hard, protecting skies, skin, and bright light sources. It's part of Beta 2.",
  },
  {
    category: "Account",
    question: "How do I change my name, country, or phone?",
    answer:
      "Sign in, open your account, and go to the Profile section. Edit any field and press Save. Changes persist to your account and reload on refresh. Your email address can't be changed directly yet; open an Account ticket if you need it updated.",
  },
  {
    category: "Account",
    question: "I didn't get my confirmation or reset email.",
    answer:
      "Check spam first. The email comes from Nimalthas Authentication. On the account page you can resend the verification email. If nothing arrives after a few minutes, open an Account ticket and we'll confirm the address on file.",
  },
  {
    category: "Account",
    question: "How do I enable two-factor authentication?",
    answer:
      "Sign in → account → Security → Enable Two-Factor. Scan the QR code with an authenticator app (1Password, Google Authenticator, Authy) and enter the 6-digit code. Keep your authenticator backed up; recovery codes are coming in a later update.",
  },
  {
    category: "Account",
    question: "How do I delete my account?",
    answer:
      "Sign in → account → Privacy → Delete My Account, and confirm. This permanently removes your account, profile, and settings. Your creative files live on your device and are never affected.",
  },
  {
    category: "Billing",
    question: "How much will Chroma cost?",
    answer:
      "Chroma is in beta and pricing will be announced closer to launch. The structure is two editions, Community and Plus, plus a future Nimalthas subscription. Nothing is billed today.",
  },
  {
    category: "Billing",
    question: "What's the difference between Community and Plus?",
    answer:
      "Community is the free entry edition: JPG and HEIC support, the core editing controls, and a lightweight workflow. Plus is the full professional workflow: RAW, 16-bit editing, advanced Smart Grade, premium styles, batch processing, and advanced exports.",
  },
];

export type KnownIssue = {
  ref: string;
  title: string;
  status: "Investigating" | "In Progress" | "Fixed" | "Monitoring";
  product: string;
  summary: string;
  workaround?: string;
};

export const knownIssues: KnownIssue[] = [
  {
    ref: "CHR-114",
    title: "Some RAW exports render darker than the editing preview",
    status: "Investigating",
    product: "Chroma Beta 1",
    summary:
      "On certain RAW files under mixed lighting, the exported image is darker than the in-app preview. Tied to color-profile handling in the export pipeline.",
    workaround: "Raise Exposure slightly in Smart Grade before export as a temporary measure.",
  },
  {
    ref: "CHR-121",
    title: "Smart Grade misses on very high-key images",
    status: "In Progress",
    product: "Chroma Beta 1",
    summary:
      "Bright, low-contrast scenes occasionally receive an under-corrected grade. The Beta 2 Smart Grade algorithm addresses this directly.",
  },
  {
    ref: "CHR-108",
    title: "First launch on macOS requires manual security approval",
    status: "Monitoring",
    product: "Chroma Beta 1",
    summary:
      "On first open, macOS may block the app until it's allowed in Privacy & Security. Expected behavior for an unsigned beta build.",
    workaround: "System Settings → Privacy & Security → Open Anyway, then relaunch.",
  },
];
