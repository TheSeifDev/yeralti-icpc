# سيف — Lead: العزل، الطابور، العقود، واجهة المتسابق
(اقرا `00-TEAM.md` الأول)

أنت الـ blocker الأول للتيم: S1 ثم S3 لازم يخلصوا بدري الليلة. بعدها كلهم بيشتغلوا بالتوازي.

## S1 — الأساس (الليلة، الأول)
- scaffold (الأوامر في `docs/06`)، TypeScript strict، ESLint، Vitest، `pnpm check`.
- تثبيت **كل** المكتبات: `zod drizzle-orm postgres drizzle-kit @node-rs/argon2 yauzl papaparse react-markdown rehype-sanitize pino @uiw/react-codemirror @codemirror/lang-cpp @codemirror/lang-python @tanstack/react-table react-hook-form web-tree-sitter` (+ grammars cpp و python)، وللـ landing `gsap @gsap/react lenis`، وللتست `vitest tsx @playwright/test`.
- `shadcn init` ثم: button input label card table badge dialog form select tabs textarea sonner skeleton dropdown-menu alert separator tooltip scroll-area.
- `config.ts` (64KB كود، 2 pending، 15s cooldown، lease 60s، 3 attempts)، `server/errors.ts` (`AppError(code, status)`).
- الـ stubs بنفس الـ signatures في `00-TEAM.md`، و`.github/CODEOWNERS`، و GitHub Action بتشغل `pnpm check`، `.env.example`، `.gitignore`.
- **خلص لما:** clone جديد + `pnpm i && pnpm check` أخضر في أقل من 5 دقايق. ابعت للجروب.

## S3 — العقود (الليلة، بعد S1)
- `db/schema.ts` بكل جداول `docs/01` **زائد**: `submissions.kind` (`contest|validation`)، `problems.validation_status` و`validated_version`، وجدول `rate_limits(key, window_start, count)` لسلسبيل.
- Migration 0000، `drizzle.config.ts`.
- `shared/schemas.ts`: Zod لكل request/response في `docs/10`، enums (`Language Verdict Status Role`)، و DTOs (اللي بيرجع للمتسابق مختلف عن المنظم).
- tag `contracts-v1`، وحدّث `docs/01` و`docs/10` بأي فرق.
- **خلص لما:** `pnpm db:migrate` شغال على قاعدة فاضية، والتيم أكد إنه شاف العقود.

## S2 — العزل (الليلة، على السيرفر)
- ثبّت isolate (`docs/08`) وشغّل smoke test. **لو معملش، اطلب مساعدة المنظمين فورًا.**
- `worker/sandbox.ts`: `initBox(id)` · `compile(boxId, lang, source, limits)` · `runTest(boxId, lang, inputPath, limits)` · `cleanupBox(id)`. بيرجعوا كائن منظم (status, time, memory, exit, oom-killed) مش نص.
- `languages.ts`: جدول اللغات. الأوامر بـ `execFile` ومصفوفة args، ومفيش shell.
- اتأكد من الـ flags بـ `isolate --help` بنفسك: `--cg --cg-mem --time --wall-time --extra-time --processes --fsize --meta --stdin --stdout --stderr`. الأرقام في الـ docs افتراضية.
- box جديد لكل اختبار، وبيدخله الـ input بس. الـ expected output عمره ما بيدخل.
- `scripts/sandbox-smoke.ts`: hello (AC) و`while(true)` (TLE).
- **خلص لما:** C++ يرجع الناتج الصح على السيرفر والـ loop يتقتل. بلّغ سلسبيل تشغّل الهجمات.

## S4 — API التسليم (18)
- `services/submissions.ts`: `createSubmission` في transaction واحدة (قفل صف الفريق `FOR UPDATE`، المسابقة شغالة بتوقيت السيرفر، المسألة منشورة، اللغة مسموحة، 64KB، idempotency، أقل من 2 pending، 15 ثانية لنفس المسألة)، `enqueueValidation`، `getForOwner` (الملكية جوه الـ query، وغيرها 404)، `listForTeam`.
- Route handlers رفيعة: guard ← Zod ← service ← DTO.
- تيستات (Postgres حقيقي): 20 POST متوازيين = max 2 pending · نفس الـ idempotency key = نفس التسليمة · فريق تاني = 404.

## S5 — الـ Worker (18)
- `queue.ts`: claim بالـ SQL في `docs/02` (round-robin بـ `last_served_at` + `SKIP LOCKED`) مع `attempt+1` و`lease_until`. heartbeat بعد كل اختبار. reaper كل 15 ثانية.
- كل كتابة: `WHERE id AND attempt AND status IN (...)`؛ 0 صفوف = worker قديم، ارميها.
- `verdict.ts` و`compare.ts` (pure في `server/judge`). ترتيب التحويل: system_error ← MLE ← TLE ← RTE ← compare.
- بعد كل تغيير حالة: `NOTIFY`. بعد AC لتسليمة contest: `void analyzeSubmission(id)` جوه try/catch. عند system_error: `void notify(...)`. عند انتهاء validation: تحديث `problems.validation_status`.
- `SIGTERM`: يخلص الشغل الجاري أو يرجّعه للطابور.
- تيستات: 10 claims متوازية مفيش تكرار · lease بعد وقوع worker · 3 فشل = system_error · attempt قديم مبيكتبش.

## S6 — الحالة الحية وصفحات المتسابق (18)
- SSE route واحد بـ `LISTEN` على connection مشتركة، بيبعت لصاحب التسليمة بس. Fallback: polling كل 3 ثواني.
- صفحات: المسائل، المسألة (statement Markdown مفلتر + editor + Submit)، التسليمات (queued ← compiling ← running ← النتيجة بأيقونة + نص + لون).
- Loading/empty/error. `dir="auto"` للنصوص و`dir="ltr"` للكود.

## S7 — الـ Scoreboard (18)
- `server/judge/scoreboard.ts` pure (`now` بيتبعت): solved ثم penalty ثم آخر AC، التجميد، pending، breakdown. تيستات جدولية بكل حالات `docs/04`.
- API + صفحة. التجميد بيتفلتر **في السيرفر**. dialog التفاصيل.

## S8 — النشر واختبار الضغط (19)
- `scripts/deploy.sh`، systemd لـ web و worker، Caddy (sslip.io لو مفيش دومين)، swap، `pg_dump` يومي ونسخة برة السيرفر، جرّب restore مرة.
- `scripts/load.ts`: 100 تسليمة. سجّل: ضايع (لازم 0)، مكرر (0)، الوقت الكلي، p95 للانتظار. دي الأرقام الوحيدة اللي تتقال في العرض.
- صفحة الصحة (طول الطابور، أقدم انتظار، heartbeat للـ worker).

## ملاحظة
الـ landing page (GSAP + Lenis) في `app/(marketing)` بس، وتتعمل لو فاضل وقت.

## Prompt البداية
```
You are my pair-programmer on "Yeraltı Judge", a lightweight programming-contest judge, for a hackathon due in 3 days. I am the tech lead.

First read, in order: AGENTS.md, docs/00-decisions.md, docs/01-architecture.md, docs/02-logic.md, docs/03-security.md, docs/07-tasks.md. Do not write code yet.

Follow the "plan before code" block in AGENTS.md and wait for my approval.

Current task: S1 (project foundation), then S3 (DB schema + Zod contracts).
S1 must: scaffold Next.js (App Router, src/, TS strict), install every dependency listed in my SEIF.md S1 (so nobody else touches package.json), init shadcn with the base components listed, add config.ts, AppError, the four stub modules (auth/guards.ts, similarity/index.ts, notify/n8n.ts, and enqueueValidation in services/submissions.ts) with the exact signatures in 00-TEAM.md, CODEOWNERS, a CI workflow running `pnpm check`, .env.example, .gitignore.
Rules: stubs must throw if NODE_ENV=production where they would bypass security. Do not invent package names or APIs; verify against the installed version. Report what you ran and its output, and what you did not run.
```
