# سلسبيل — Security + صفحات المنظم
(اقرا `00-TEAM.md` الأول)

الأمان 15% من التقييم، والتقرير اللي هتكتبيه هو دليلنا. مفيش حاجة بتتعدل برة فولدراتك: لو محتاجة جدول أو مكتبة ابعتي `CONTRACT:` في الجروب.

## F1 — ملفات الهجوم (الليلة)
في `tests/attacks/<id>/`: ملف `.cpp` وملف `.py` لكل هجوم، و`expected.json` (`{ "verdict": "...", "mustNotHang": true }`).

| ID | المحتوى | المتوقع |
|---|---|---|
| ATK-01 | يقرا `/etc/passwd` ومسارات التطبيق و`.env` | RTE/WA ومفيش تسريب في المخرجات |
| ATK-02 | يفتح socket لشبكة | فشل |
| ATK-03 | fork loop | RTE/TLE والسيرفر شغال |
| ATK-04 | `while(true)` و`sleep(100)` | TLE (CPU و wall) |
| ATK-05 | يحجز 2GB | MLE |
| ATK-06 | يطبع بلا نهاية | RTE (output limit) |
| ATK-07 | compile bomb: templates عميقة و`#include` ضخم | CE سريع |
| ATK-08 | يكتب ملف جوه الـ box في اختبار 1 ويقراه في اختبار 2 | الملف مش موجود |

`tests/attacks/run.ts` بيستخدم `sandbox.ts` (سيف) حسب الـ signature: `initBox · compile · runTest · cleanupBox`، على box ids `10-19` بس. اكتبيه الليلة وشغّليه لما S2 يخلص.
**ممنوع تشغيل ملفات الهجوم برة الـ sandbox. الـ runner يرفض يشتغل لو `FAKE_SANDBOX=1`.**

## F2 — Auth (18)
- `password.ts` (argon2id)، `session.ts` (توكن عشوائي 32 byte، تخزين SHA-256 بس، cookie: HttpOnly + Secure + SameSite=Lax، تنتهي آخر يوم المسابقة).
- استبدلي جسم `guards.ts` من غير تغيير الـ signature. أضيفي `assertSameOrigin(req)` للـ mutations.
- `/api/auth/login` و`/logout` وصفحة login. Rate limit: 5 محاولات / 5 دقايق لكل username+IP على جدول `rate_limits`، ورسالة خطأ واحدة لكل الحالات.
- `proxy.ts` للـ redirect بس، والحماية الحقيقية في كل handler.
- تيستات: INT-LOGIN · INT-AUTH (فريق A لا يقرا تسليمة B) · INT-CSRF.

## F3 — رفع الاختبارات والتحقق (18)
- `zip.ts` بـ yauzl: رفض `..` والمسارات المطلقة والـ symlinks؛ أقصى 200 ملف و50MB بعد الفك و10MB للملف؛ الأسماء `^\d+\.(in|out)$` وكل `.in` ليه `.out`.
- الكتابة في فولدر مؤقت ثم `rename` ذري إلى `DATA_DIR/problems/<id>/v<n>/`. بعدها إدخال `test_cases`، وزيادة `tests_version`، وإلغاء `validation_status`.
- رفع الحل المرجعي ثم `enqueueValidation`. endpoint النشر يرفض لو `validation_status != passed` أو `validated_version != tests_version`. القوالب (`templates`) بتتخزن.
- UNIT-ZIP: ملفات خبيثة متولدة بالكود (zip slip، symlink، bomb، مسارات متداخلة).
- جزء الـ validation الفعلي بيستنى S5، فاعمليه آخر حاجة.

## F4 — صفحات المنظم (19)
- مسابقات: الاسم والبداية والنهاية والتجميد (توقيت واضح). مسائل: statement Markdown مع preview مفلتر (`react-markdown` + `rehype-sanitize`)، الحدود، الرفع، حالة الـ validation، النشر.
- فرق: استيراد CSV بـ papaparse، باسوردات عشوائية بتظهر **مرة واحدة** وتنزل CSV مع حماية CSV-injection (UNIT-CSV).
- زر Rejudge بيكلم `POST /api/admin/submissions/:id/rejudge` (سيف). لو لسه مش جاهز خليه disabled.
- **كل** تعديل بيكتب في `audit_log`، وصفحة عرض له.

## F5 — التقوية والتقرير (19)
- headers: CSP (ابدئي Report-Only وجربي المتصفح لأن Next والـ editor ممكن يكسروها)، `nosniff`، `frame-ancestors 'none'`، `Referrer-Policy`.
- مراجعة **كل** route على checklist `docs/03`، تشغيل ATK كاملة على السيرفر، `pnpm audit --prod`، فحص أسرار في `git log`، وتأكيد إن التطبيق مش بيشتغل بـ `FAKE_SANDBOX` في production.
- اكتبي `docs/security-report.md`: لكل هجوم النتيجة الفعلية.

## مراجعتك لسيف
ركزي على S2 (flags) و S4 (الملكية والـ transaction) و S5 (حماية الـ attempt).

## Prompt البداية
```
You are helping me (security owner) on "Yeraltı Judge", a lightweight contest judge, hackathon due in 3 days. I own: src/server/auth/**, src/proxy.ts, next.config.ts headers, services/{contests,problems,teams}.ts, zip.ts, csv.ts, app/(auth)/**, app/(admin)/** (except alerts and health), app/api/auth/**, app/api/admin/{contests,problems,teams}/**, tests/attacks/**, tests/integration/auth*.
I do NOT touch db/schema.ts, shared/schemas.ts, package.json, config.ts or other people's folders: if I need a change there, tell me the exact CONTRACT request to post in the group.

Read in order: AGENTS.md, docs/03-security.md, docs/04-testing.md, docs/02-logic.md, docs/10-api.md, docs/07-tasks.md. Do not write code yet. Use the plan-before-code block from AGENTS.md and wait for my approval.

Current task: F1 (attack files) in tests/attacks/. For each ATK-01..ATK-08 write a C++ and a Python file plus expected.json, and tests/attacks/run.ts that drives src/worker/sandbox.ts (initBox, compile, runTest, cleanupBox; box ids 10-19 only). The runner must never execute attack code outside the sandbox and must refuse to run when FAKE_SANDBOX=1.
Do not invent isolate flags or APIs; if you need one, ask me to verify it on the server. Report what you ran and what you did not.
```
