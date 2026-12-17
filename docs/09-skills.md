# Skills

## Local (in `.claude/skills/`)
judge-task-planner · judge-secure-api · judge-sandbox · judge-testing · judge-similarity · judge-ui

Claude Code reads that folder. For other agents copy it to the folder they use (often `.agents/skills/`).

## To download
اقرا الـ SKILL.md (وأي scripts) قبل التثبيت: skill من مصدر غريب ممكن يشغل أوامر على جهازك.
```bash
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices
npx skills add vercel-labs/agent-skills --skill web-design-guidelines
npx skills add anthropics/skills --skill frontend-design
npx skills add shadcn/ui --skill shadcn
npx skills add https://github.com/greensock/gsap-skills     # landing only
npx skills add supabase/agent-skills                        # Postgres practices
```
لو اسم skill اتغير: `npx skills add <owner/repo> --list`.
