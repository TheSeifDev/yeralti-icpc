# التسكات (3 أفراد)

كل تاسك = branch + PR. اللي بيراجع: سيف لسلسبيل وندي، وسلسبيل لسيف (تركيز أمني).

## سيف — Lead: العزل، الطابور، الهيكل، واجهة المتسابق
| ID | اليوم | التاسك | خلص لما |
|---|---|---|---|
| S1 | 17 | repo + scaffold + CI | `pnpm check` أخضر |
| S2 | 17 | isolate + `sandbox.ts` | C++ يرجع AC على السيرفر |
| S3 | 17 | `schema.ts` + `schemas.ts` (مع التيم) | الكل متفق و merged |
| S4 | 18 | submit service + limits | تيستات INT بتعدي |
| S5 | 18 | worker: claim, lease, verdicts | تيستات الطابور |
| S6 | 18 | SSE + صفحات المسألة والتسليمات | الحالة بتتغير لحظيًا |
| S7 | 18 | scoreboard (logic + UI) | تيستات الحساب |
| S8 | 19 | deploy, swap, backup, load test | رقم مقاس |

## سلسبيل — Security + المنظم
| ID | اليوم | التاسك | خلص لما |
|---|---|---|---|
| F1 | 17 | ملفات الهجوم ATK-01..07 | جاهزة تتجرب على S2 |
| F2 | 18 | auth, sessions, `requireRole`, rate limit | INT-LOGIN و INT-AUTH |
| F3 | 18 | رفع ZIP الآمن + validation للحل المرجعي | UNIT-ZIP |
| F4 | 19 | صفحات المنظم (contest/problem/teams CSV) + audit log | مسابقة تتعمل من المتصفح |
| F5 | 19 | headers, CSRF, مراجعة كل route, تشغيل الهجوم | checklist 03 |

## ندي — AI engineer + n8n
| ID | اليوم | التاسك | خلص لما |
|---|---|---|---|
| N1 | 17 | عينة الـ 20 زوج | في `tests/similarity-sample` |
| N2 | 18 | tokenize + winnow + score (pure) | unit tests |
| N3 | 19 | pipeline + جدول alerts + ضبط الـ threshold | أرقام caught / false |
| N4 | 19 | شاشة المراجعة side-by-side + القرار | قرار متسجل باسم الحكم |
| N5 | 19 | n8n: system_error و alert → Telegram | webhook موقع HMAC |
| N6 | 20 | الفيديو والعرض | نسخة احتياطية مسجلة |

## Dependencies
S3 قبل الكل · S2 قبل S5 و F3 · F2 قبل ربط S4 و F4 · S5 قبل S8 · N2 يشتغل لوحده على ملفات.
قبل ما F2 يخلص، استخدموا `requireRole` stub في dev بس (ممنوع يتعمله deploy).

## Sync
10 دقايق الصبح وبالليل: خلصت إيه، واقف على إيه. لو حد واقف أكتر من 45 دقيقة يقول.

## العضو الرابع
مفيش تاسكات متعلقة بيها. لو رجعت: اختبار E2E، مراجعة النصوص، الـ landing.
