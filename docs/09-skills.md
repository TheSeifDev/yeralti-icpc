# Agent skills

## Local skills in `.claude/skills/`

`judge-task-planner` · `judge-secure-api` · `judge-sandbox` · `judge-testing` · `judge-similarity` · `judge-ui`

Claude Code reads this folder. For other agents, copy the skills into the folder they use, often `.agents/skills/`.

## Installing external skills

Read each `SKILL.md` and any included scripts before installing. A skill from an unknown source may run commands on your machine.

```bash
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices
npx skills add vercel-labs/agent-skills --skill web-design-guidelines
npx skills add anthropics/skills --skill frontend-design
npx skills add shadcn/ui --skill shadcn
npx skills add https://github.com/greensock/gsap-skills     # landing page only
npx skills add supabase/agent-skills                        # PostgreSQL practices
```

If a skill name changes, list the available skills with `npx skills add <owner/repo> --list`.
