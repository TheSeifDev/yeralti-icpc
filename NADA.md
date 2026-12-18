# ندي — AI Engineer + n8n
(اقرا `00-TEAM.md` الأول)

الأرقام اللي هتطلع من شغلك (كام نسخة اتمسكت وكام بريء اتعلّم غلط) هتتقال للجنة **زي ما طلعت**. مش بنجمّل.

## N1 — عينة الاختبار (الليلة)
- اختاري 2-3 مسائل بسيطة (مجموع زوجين، أطول subarray، knapsack صغيرة).
- حوالي 20 زوج في `tests/similarity-sample/pairs/<id>/{a.cpp,b.cpp,label.json}`، و`label.json = { "label": "copy"|"independent", "kind": "...", "notes": "..." }`.
- الأنواع: نسخ بأسماء متغيرة · نسخ بترتيب دوال مختلف · نسخ بتعليقات ومسافات مختلفة · نسخ مع تفكيك دوال · **مستقلين فعلًا** (يفضّل يكتبهم حد غيرك) · مستقلين بنفس الـ template وfast IO.
- معظمها C++ وكام زوج Python. قسّميهم نصفين: **dev** (لضبط الـ threshold) و**test** (للأرقام النهائية).
- سجّلي مين كتب إيه. لو استخدمتي AI في التوليد اكتبيه في الملاحظات، ومتقوليش "مستقلين" لو مش كده.

## N2 — الخوارزميات (18، pure، بدون DB)
- `tokenize.ts` بـ tree-sitter (cpp و python): بيشيل التعليقات، identifiers ← `ID`، الأرقام ← `NUM`، النصوص ← `STR`، ويحتفظ بالـ keywords والعوامل ومواضع الأسطر.
- `winnow.ts`: k-grams على الـ tokens (ابدئي بـ k=9) ← hash ← winnowing (window 4). كل fingerprint: `{hash, startLine, endLine}`.
- `score.ts`: `|A∩B| / min(|A|,|B|)`، والأجزاء المتشابهة كـ ranges، وحد أدنى 20 fingerprint عشان يتحسب.
- الإعدادات في `similarity/config.ts`. الـ wasm للـ grammars محتاج مسار ثابت؛ بلّغي سيف لو احتاج `serverExternalPackages` في `next.config`. التحليل بيشتغل في الـ worker مش في route.
- تيستات: نسخة بأسماء متغيرة ← score عالي · كودين مستقلين ← منخفض · تعليقات متغيرة ← نفس النتيجة.

## N3 — الـ pipeline والأرقام (19)
- `analyzeSubmission(id)`: تسليمات AC فقط (أول AC لكل فريق/مسألة)، نفس المسألة واللغة وفريق مختلف. استبعاد fingerprints الـ templates، وأي fingerprint عند أكتر من 30% من الفرق (فقط لما 10 فرق حلّوا). Upsert في `alerts` (الزوج unique) بـ reason مكتوب بصيغة ثابتة، مثل:
  `83% من fingerprints الحل A موجودة في B (142 من 171). 3 مقاطع: الأسطر 12-40 ↔ 9-37... فرق وقت التسليم 4 دقايق (معلومة مساعدة بس).`
- `scripts/similarity-eval.ts`: يجرب thresholds على نصف dev، ويطلّع confusion matrix على نصف test.
- `docs/similarity-report.md`: الأرقام كما طلعت + إنها عينة صغيرة.

## N4 — شاشة المراجعة (19، تتأجل لو اتأخرنا)
- `(admin)/alerts`: جدول بفلتر حالة، وتفصيل بكودين جنب بعض ومتلونين (CodeMirror read-only مع line decorations).
- الأزرار: طلب توضيح / تأكيد / رفض + ملاحظة. القرار بيتسجل باسم الحكم من الـ session. الحالات: `open ← explanation_requested ← confirmed | rejected`.
- صفحة الفريق `(contest)/notices/[id]`: رسالة محايدة وكوده هو بس **بدون كود الفريق التاني**، وخانة رد. الـ service بيتأكد إن الفريق طرف في التنبيه.
- الصياغة "يحتاج مراجعة" مش "غش". مفيش خصم ولا استبعاد تلقائي.

## N5 — n8n (19)
- `notify/n8n.ts`: توقيع HMAC مع timestamp، timeout 3 ثواني، مبيستناش، ومبيرميش error. الـ payload IDs بس، من غير كود ولا أسماء.
- n8n Cloud (الشهر المجاني): Webhook ← تحقق من الـ signature والـ timestamp في Code node ← رسالة Telegram للأحداث `system_error` و`alert_created`.
- UNIT-HMAC، وسلسبيل تراجعه.

## N6 — العرض (20)
فيديو بديل، سلايدات حسب `docs/11`، سيناريو الـ 7 خطوات، وأرقام التقارير الفعلية. تجربة كاملة مرتين.

## Prompt البداية
```
You are helping me (AI engineer) on "Yeraltı Judge", a lightweight contest judge, hackathon due in 3 days. I own: src/server/similarity/**, src/server/notify/**, services/alerts.ts, app/(admin)/alerts/**, app/(contest)/notices/**, app/api/admin/alerts/**, app/api/alerts/**, tests/similarity-sample/**, tests/unit/similarity/**, scripts/similarity-eval.ts.
I do NOT touch db/schema.ts, shared/schemas.ts, package.json, config.ts or other people's folders: if I need a change there, tell me the exact CONTRACT request to post in the group.

Read in order: AGENTS.md, docs/02-logic.md (Similarity section), docs/03-security.md, docs/04-testing.md, docs/07-tasks.md. Do not write code yet. Use the plan-before-code block from AGENTS.md and wait for my approval.

Current task: N2 — pure functions: tokenize.ts (web-tree-sitter, cpp + python), winnow.ts, score.ts, config.ts, with table-driven vitest tests. No DB, no network, no LLM: code never leaves the server. Fingerprints keep {hash,startLine,endLine}. Parameters (k, window, min fingerprints) live in similarity/config.ts and are NOT tuned by guessing: they are tuned later on the dev half of the sample set. Verify web-tree-sitter's real API and how to load the wasm grammars in Node before writing; do not guess. Report what you ran and what you did not.
```
