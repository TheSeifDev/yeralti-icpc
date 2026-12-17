---
name: judge-ui
description: Use when building pages or components.
---

- shadcn first, lucide icons, Tailwind tokens; no hand-rolled dialogs or tables.
- Server Components by default. Loading, empty, error states.
- Verdict = icon + text + color (never color only). Keyboard accessible. Arabic/English with dir="auto"; code blocks dir="ltr".
- GSAP/Lenis only in app/(marketing); use useGSAP cleanup and respect prefers-reduced-motion.
