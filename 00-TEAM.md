# Yeraltı Judge — قواعد التيم (الكل يقراها قبل أي سطر كود)

التسليم: 20 ديسمبر. التيم: سيف (Lead) · سلسبيل (Security + المنظم) · ندي (AI + n8n).
كل واحد يقرا الملف ده + ملفه الشخصي (`SEIF.md` / `SALSABEEL.md` / `NADA.md`).

## 1) الفولدرات: كل واحد ليه فولدراته ومحدش يلمس فولدر التاني

| سيف | سلسبيل | ندي |
|---|---|---|
| `src/worker/**` | `src/server/auth/**` | `src/server/similarity/**` |
| `src/server/judge/**` | `src/proxy.ts`، `next.config.ts` (headers) | `src/server/notify/**` |
| `src/server/db/**` و `src/shared/**` (عقود) | `src/server/services/{contests,problems,teams}.ts` | `src/server/services/alerts.ts` |
| `src/server/services/submissions.ts` | `src/server/zip.ts`، `src/server/csv.ts` | `src/app/(admin)/alerts/**` |
| `src/app/(contest)/**` | `src/app/(auth)/**` | `src/app/(contest)/notices/**` (استثناء) |
| `src/app/(admin)/health/**` (استثناء) | `src/app/(admin)/**` (غير alerts و health) | `tests/similarity-sample/**` |
| `src/app/api/{submissions,scoreboard}/**` | `src/app/api/auth/**` | `scripts/similarity-eval.ts` |
| `src/app/api/admin/{health,submissions}/**` | `src/app/api/admin/{contests,problems,teams}/**` | `src/app/api/admin/alerts/**` و `src/app/api/alerts/**` |
| `src/components/layout/**` و `components/ui/**` | `tests/attacks/**` | `tests/unit/similarity/**` |
| `scripts/**` (deploy) و `src/config.ts` | `tests/integration/auth*` | |

الملف `.github/CODEOWNERS` بيطبّق الجدول ده تلقائيًا.

## 2) ملفات مشتركة: سيف بس هو اللي يعدلها
`db/schema.ts` · `shared/schemas.ts` · `config.ts` · `package.json` · `pnpm-lock.yaml` · migrations · `components/ui/**` · `components/layout/nav-links.ts`

- سيف بيثبت **كل** المكتبات ومكونات shadcn في S1، فمحدش هيعمل `pnpm add` ويعمل conflict.
- محتاج جدول أو عمود أو مكتبة؟ ابعت في الجروب: `CONTRACT: عايز عمود X في جدول Y لأن...`. سيف بيعدّل ويعمل merge في 30 دقيقة.
- conflict في الـ lockfile: متعدلوش بإيدكم. `git checkout origin/main -- pnpm-lock.yaml && pnpm install`.

## 3) الـ stubs (عشان محدش يستنى حد)
سيف في S1 بيعمل الملفات دي بنفس الـ signature النهائي. أول ما صاحب الملف يعمل فيه PR يبقى الملف بتاعه.

```ts
// src/server/auth/guards.ts   (سلسبيل)
export type Session = { teamId: string; role: "contestant" | "organizer" };
export async function requireRole(req: Request, roles: Session["role"][]): Promise<Session>;
// stub: بيقرا headers "x-dev-team" و "x-dev-role"، وبيرمي خطأ لو NODE_ENV=production

// src/server/similarity/index.ts   (ندي)
export async function analyzeSubmission(submissionId: string): Promise<void>;
// stub: no-op. العقد: مبيرميش error أبدًا، و idempotent

// src/server/notify/n8n.ts   (ندي)
export async function notify(event: "system_error" | "alert_created", ids: Record<string, string>): Promise<void>;
// stub: no-op. العقد: مبيرميش error، timeout 3 ثواني، IDs بس من غير كود

// src/server/services/submissions.ts   (سيف)
export async function enqueueValidation(a: { problemId: string; language: "cpp" | "python"; code: string; actorId: string }): Promise<{ id: string }>;
// بدون rate limits، kind='validation'، بيتحكم زي أي تسليمة، ومبيظهرش في الـ Scoreboard
```

الـ worker (سيف) بيحدّث `problems.validation_status` (`pending|passed|failed`) و `validated_version` لما تسليمة الـ validation تخلص. سلسبيل بتقرا الأعمدة دي وبتشترط `passed` و `validated_version = tests_version` قبل النشر.

ملفات الاختبارات (من ZIP) بتتخزن برة الريبو وبرة الـ sandbox: `DATA_DIR/problems/<id>/v<n>/<k>.in|.out`. سلسبيل بتكتب، والـ worker بيقرا، و`test_cases` فيها المسارات النسبية.

## 4) Git
- `main` محدش بيعمل عليه push. الشغل في `feat/<task-id>-اسم` (مثال `feat/F2-auth`).
- PR صغير (أقل من ~300 سطر). قبل ما تفتحه: `git pull --rebase origin main` و `pnpm check`.
- Squash merge بعد مراجعة واحدة، والمراجعة في 30 دقيقة. لو متأخرة رنّوا على الجروب.
- لو مفيش branch protection: اتفقوا بالكلام إن محدش يـ push على main.
- commits متكررة طول الأيام (دليل إن الكود اتكتب في الهاكاثون).
- المراجعة: سيف يراجع سلسبيل وندي. سلسبيل تراجع سيف بتركيز أمني (خصوصًا S2 و S4 و S5).

## 5) السيرفر (جهاز واحد للتلاتة)
- سيف بس بيعمل deploy على `/srv/yeralti`. مفيش حد تاني بيمس الـ production.
- كل واحد ليه user و SSH key خاصة بيه. مفيش مشاركة لمفتاح root.
- ممنوع تشغيل worker تاني على الـ production DB. كل واحد قاعدة بياناته: `yeralti_seif` / `yeralti_salsabeel` / `yeralti_nada`.
- أرقام الـ box بتاعة isolate: **سيف 0-9 · سلسبيل 10-19 · ندي 20-29**. غير كده هتدوسوا على بعض.
- على جهازكم المحلي: `FAKE_SANDBOX=1` للـ UI والـ API. أي اختبار عزل حقيقي على السيرفر بس. ممنوع `FAKE_SANDBOX` في production.

## 6) مين ينتظر مين

| التاسك | بيستنى | الحل لحد ما يخلص |
|---|---|---|
| الكل (الريبو) | S1 | اشتغلوا في فولدر مؤقت وانقلوه بعدين |
| الكل (جداول وأنواع) | S3 (`contracts-v1`) | اكتبوا على الأنواع المتفق عليها في الـ docs |
| F1 تشغيل الـ runner | S2 (`sandbox.ts`) | اكتبي ملفات الهجوم الأول |
| F2 | S1 و S3 | لا شيء |
| F3 (الرفع والـ ZIP) | S3 | بدون worker. جزء الـ validation الفعلي بيستنى S5 |
| F4 | F2 لتجربة الـ auth الحقيقية | `requireRole` stub في dev |
| N2 | S1 بس | pure functions على ملفات من غير DB |
| N3 | N2 و S3، والربط مع S5 | الـ stub `analyzeSubmission` |
| N4 | N3 | بيانات alerts وهمية (seed) |
| N5 | S1 | الـ stub موجود |
| S4 | S3 | `requireRole` stub |
| S5 | S2 و S3 | `FAKE_SANDBOX=1` |
| S7 | S3 | pure function على بيانات اختبار |
| S8 | S5 و F2 | |

**ترتيب الليلة:** S1 ← S3 ← الكل يبدأ بالتوازي. S2 على السيرفر بالتوازي مع S3.

## 7) الروتين
- 10 دقايق الصبح وبالليل: خلصت إيه، واقف على إيه، محتاج إيه من مين. واقف أكتر من 45 دقيقة؟ قول.
- اتنين محتاجين نفس الملف: `LOCK: بعدّل X` في الجروب، ويتفك بعد الـ merge.
- قبل أي يوم: `git checkout main && git pull` ثم branch جديد.
- أي تغيير في عقد (جدول، Zod، signature): سيف بس، ويعلن بعد الـ merge.

## 8) البوابات
- **17/12:** repo + `contracts-v1` + C++ يرجع AC من السيرفر. **وفورم Day 1 قبل 11:59 بالليل.**
- **18/12:** مسابقة صغيرة كاملة من المتصفح، ونشرها على السيرفر.
- **19/12:** كل ATK اتجربت و100 تسليمة من غير ضياع. **Feature freeze الساعة 11 بالليل.**
- **20/12:** إصلاحات بس، والتسليم بساعات قبل الإغلاق (اتأكدوا من وقت الإغلاق بالظبط).

## 9) لو اتأخرنا، ترتيب الحذف
Memgraph ← حركات الـ landing ← n8n ← رد الفريق على التنبيه ← استيراد CSV (seed script) ← Python.
**مش بنحذف أبدًا:** العزل، التحقق من الصلاحيات، حماية الـ attempt.

## 10) Prompt موحد لأي تاسك جاي
```
Task <ID> from docs/07-tasks.md. Re-read AGENTS.md and the docs it points to for this topic.
Send the plan block first (TASK, GOAL, READ, REUSE, FILES, LOGIC, SECURITY, TESTS, NOT DOING) and stop.
Only touch files in my ownership list. If another person's file must change, give me the CONTRACT message instead of editing it.
After implementing: run pnpm check, show the output, list what is not covered.
```
قبل أي تاسك حساس (S2 · S4 · S5 · F2 · F3): واحد من التيم يبص على الـ **plan** قبل ما الـ agent يكتب.
