export type IconName =
  | "gavel"
  | "listChecks"
  | "shieldCheck"
  | "code"
  | "terminal"
  | "database"
  | "layers"
  | "radio"
  | "scale"
  | "activity"
  | "trophy"
  | "user"
  | "clipboard"
  | "graduation"
  | "building"
  | "server"
  | "fileCheck"
  | "message"
  | "scan";

export type LinkItem = { label: string; href: string };

export const content = {
  brand: {
    name: "Yeraltı Judge",
    badge: "ICPC",
    tagline: "A lightweight programming contest judge for university ICPC clubs.",
  },
  a11y: {
    skipToContent: "Skip to content",
  },
  nav: {
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Similarity review", href: "#similarity" },
      { label: "Security", href: "#security" },
      { label: "FAQ", href: "#faq" },
    ] satisfies LinkItem[],
    login: { label: "Log in", href: "/login" } satisfies LinkItem,
    cta: { label: "Join a contest", href: "/login" } satisfies LinkItem,
    menuLabel: "Open menu",
    closeLabel: "Close menu",
    menuTitle: "Menu",
    menuDescription: "Site navigation",
    primaryLabel: "Primary",
    mobileLabel: "Mobile",
  },
  hero: {
    techLabel: "Built with",
    badge: {
      tag: "New",
      label: "Explainable similarity review",
      href: "#similarity",
    },
    title: "Programming contests",
    titleAccent: "you can trust.",
    subtitle:
      "A lightweight judge for university clubs: a fair queue, sandboxed execution, live verdicts, and similarity checks a human can actually review.",
    primaryCta: { label: "Join a contest", href: "/login" } satisfies LinkItem,
    secondaryCta: { label: "See how it works", href: "#how-it-works" } satisfies LinkItem,
    floatingTags: [{ label: "Team Phantoms" }, { label: "Judge" }],
    console: {
      label: "Live judge console",
      caption: "Illustrative",
      queueLabel: "Fair queue",
      queueTeams: ["A", "B", "C", "A", "B", "C"],
      submissionLabel: "Submission #412",
      language: "C++",
      code: [
        "#include <bits/stdc++.h>",
        "int main() {",
        "  int n; cin >> n;",
        "  vector<int> a(n);",
        "}",
      ],
      flow: ["queued", "compiling", "running", "verdict"],
      verdictLabel: "Verdict",
      verdict: "AC",
      verdictNote: "Every test passed",
    },
    techMarks: [
      { label: "C++", icon: "code" },
      { label: "Python", icon: "terminal" },
      { label: "PostgreSQL", icon: "database" },
      { label: "isolate", icon: "shieldCheck" },
      { label: "Next.js", icon: "layers" },
      { label: "Live SSE", icon: "radio" },
    ] satisfies { label: string; icon: IconName }[],
  },
  marquee: {
    items: [
      "Fair queue",
      "Sandboxed execution",
      "Live verdicts",
      "ICPC scoreboard",
      "Explainable similarity review",
    ],
  },
  platform: {
    index: "01",
    eyebrow: "The contest platform for ICPC clubs",
    title: "The judge built for",
    titleAccent: "university clubs",
    cta: { label: "Discover the platform", href: "#features" } satisfies LinkItem,
    stats: [
      {
        icon: "listChecks",
        value: 6,
        caption: "Verdicts: AC, WA, TLE, MLE, RTE, CE",
      },
      {
        icon: "shieldCheck",
        value: 0,
        caption: "Automatic penalties from similarity alerts",
      },
      {
        icon: "code",
        value: 2,
        caption: "Languages at launch: C++ and Python",
      },
      {
        icon: "server",
        value: 1,
        caption: "Small server is enough to run a contest",
      },
    ] satisfies { icon: IconName; value: number; caption: string }[],
  },
  features: {
    index: "02",
    eyebrow: "Features",
    title: "A judge built for",
    titleAccent: "fair contests",
    description:
      "The essentials for running a club contest, with no extra moving parts.",
    queueVisual: ["A", "B", "C", "A", "B", "C"],
    statusFlow: ["queued", "compiling", "running", "verdict"],
    verdicts: ["AC", "WA", "TLE", "MLE", "RTE", "CE"],
    items: [
      {
        icon: "scale",
        title: "Fair queue",
        description:
          "Round-robin per team, so one busy team never blocks everyone else.",
      },
      {
        anchor: "security",
        icon: "shieldCheck",
        title: "Sandboxed execution",
        description:
          "Every run happens inside isolate with no network and strict time, memory, process and output limits.",
      },
      {
        icon: "activity",
        title: "Live status",
        description:
          "Follow each submission from queued → compiling → running → verdict.",
      },
      {
        icon: "trophy",
        title: "ICPC scoreboard",
        description:
          "Standard penalty rules with a freeze, computed on the server.",
      },
    ] satisfies {
      anchor?: string;
      icon: IconName;
      title: string;
      description: string;
    }[],
  },
  howItWorks: {
    index: "03",
    eyebrow: "How it works",
    title: "From setup to decision in",
    titleAccent: "four steps",
    description: "A short, predictable loop for organizers and teams.",
    steps: [
      {
        number: "01",
        icon: "clipboard",
        title: "Create the contest",
        description:
          "Set the contest window, freeze time and problems from one dashboard.",
      },
      {
        number: "02",
        icon: "fileCheck",
        title: "Validate each problem with a reference solution",
        description:
          "A reference solution must pass every test before a problem can be published.",
      },
      {
        number: "03",
        icon: "radio",
        title: "Teams submit and watch live",
        description:
          "Contestants get an instant submission ID and live status updates.",
      },
      {
        number: "04",
        icon: "message",
        title: "Review similarity alerts and decide",
        description:
          "Matching parts and reasons are shown side by side; a human records the decision.",
      },
    ] satisfies {
      number: string;
      icon: IconName;
      title: string;
      description: string;
    }[],
  },
  builtFor: {
    index: "04",
    eyebrow: "Built for",
    title: "Made for everyone at the",
    titleAccent: "contest",
    description:
      "Different roles, one calm workflow — each with a real problem answered.",
    audiences: [
      {
        icon: "user",
        audience: "Contestants",
        pain: "Did my submission arrive?",
        answer: "Instant submission ID and live status from queue to verdict.",
      },
      {
        icon: "clipboard",
        audience: "Organizers",
        pain: "Setup is complicated.",
        answer: "One dashboard to run the contest, problems and teams.",
      },
      {
        icon: "graduation",
        audience: "Coaches and judges",
        pain: "A similarity percent without explanation.",
        answer: "Side-by-side evidence and a recorded decision.",
      },
      {
        icon: "building",
        audience: "Clubs",
        pain: "Limited budget and servers.",
        answer: "Runs on a single VPS.",
      },
    ] satisfies {
      icon: IconName;
      audience: string;
      pain: string;
      answer: string;
    }[],
  },
  similarity: {
    index: "05",
    eyebrow: "Similarity review",
    title: "Evidence, not",
    titleAccent: "accusations.",
    description:
      "Similarity alerts flag pairs of submissions for a closer look. They are a signal for review, not a verdict.",
    points: [
      {
        icon: "shieldCheck",
        text: "No automatic penalty. An alert only marks a pair as needs review.",
      },
      {
        icon: "user",
        text: "A human decides. Organizers see the matching lines and the reason before recording a decision.",
      },
      {
        icon: "message",
        text: "Teams can reply before the decision is logged.",
      },
      {
        icon: "scan",
        text: "Not AI detection. This compares submissions for structural similarity; it does not detect AI-written code.",
      },
    ] satisfies { icon: IconName; text: string }[],
    mock: {
      caption: "Illustrative example",
      badge: "Needs review",
      summary: "Matching structure · lines 3–8 highlighted",
      paneLabels: ["Team A · #412", "Team B · #418"],
      lines: [
        { n: 1, a: "#include <bits/stdc++.h>", b: "#include <iostream>", match: false },
        { n: 2, a: "using namespace std;", b: "using namespace std;", match: false },
        { n: 3, a: "int main() {", b: "int main() {", match: true },
        { n: 4, a: "  int n; cin >> n;", b: "  int n; cin >> n;", match: true },
        { n: 5, a: "  vector<int> a(n);", b: "  vector<int> a(n);", match: true },
        { n: 6, a: "  for (int i = 0; i < n; i++)", b: "  for (int i = 0; i < n; i++)", match: true },
        { n: 7, a: "    cin >> a[i];", b: "    cin >> a[i];", match: true },
        { n: 8, a: "  sort(a.begin(), a.end());", b: "  sort(a.begin(), a.end());", match: true },
        { n: 9, a: "}", b: "}", match: false },
      ],
    },
  },
  faq: {
    index: "06",
    eyebrow: "FAQ",
    title: "Frequently asked",
    titleAccent: "questions",
    helper: "Still curious? Reach out to the team.",
    cta: { label: "Get in touch", href: "#" } satisfies LinkItem,
    items: [
      {
        question: "Do you detect AI-generated code?",
        answer:
          "No. We detect similarity between submissions and show the evidence.",
      },
      {
        question: "What happens when two solutions are flagged?",
        answer:
          "Organizers see the matching parts and the reason; nothing is penalised automatically; the team can reply; the decision is logged.",
      },
      {
        question: "How is submitted code isolated?",
        answer:
          "It runs in an isolate sandbox with no network and limits on CPU time, memory, processes and output.",
      },
      {
        question: "How many submissions can it handle?",
        answer: "We will publish the measured result of our load test here.",
      },
      {
        question: "Is this a replacement for DOMjudge?",
        answer:
          "No. DOMjudge is mature; we focus on easy setup and explained similarity review for clubs.",
      },
    ] satisfies { question: string; answer: string }[],
  },
  finalCta: {
    title: "Run your next contest with",
    titleAccent: "confidence.",
    subtitle:
      "Fair queues, isolated execution, and explainable similarity review on one small server.",
    primaryCta: { label: "Join a contest", href: "/login" } satisfies LinkItem,
    secondaryCta: { label: "See how it works", href: "#how-it-works" } satisfies LinkItem,
  },
  footer: {
    columns: [
      {
        title: "Product",
        links: [
          { label: "Features", href: "#features" },
          { label: "How it works", href: "#how-it-works" },
          { label: "Similarity review", href: "#similarity" },
          { label: "FAQ", href: "#faq" },
        ],
      },
      {
        title: "Project",
        links: [
          { label: "Security", href: "#security" },
          { label: "Architecture", href: "#" },
          { label: "Documentation", href: "#" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Privacy", href: "#" },
          { label: "Terms", href: "#" },
          { label: "Code of conduct", href: "#" },
        ],
      },
    ] satisfies { title: string; links: LinkItem[] }[],
    backToTop: "Back to top",
    copyright: "© 2026 Yeraltı Judge · Judge Hackathon 2026",
  },
} as const;

export type SiteContent = typeof content;
