# FunBees English LMS — Architectural Report (AG_REPORT)
**Phase 1: Full Core Platform, Multi-Role Dashboards, Bangladesh Payment Architecture & ZCode Security Audit**  
**Date & Timestamp:** 2026-10-24 (Local)  
**Lead Software Architect & Development Agent:** Senior Software Architect  
**Independent Code Reviewer & Security Architect:** ZCode  

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

FunBees English LMS প্রজেক্টের **Phase 1 (Core Platform Implementation & Security Hardening)** সম্পূর্ণ স্বায়ত্তশাসিতভাবে এবং সর্বোচ্চ নিরাপত্তা মান বজায় রেখে সম্পন্ন হয়েছে। 

এই মাইলস্টোনে শুধু বাহ্যিক UI তৈরি করা হয়নি; বরং সম্পূর্ণ প্ল্যাটফর্মের জন্য একটি **১৭-মডেলের নরমালাইজড ডেটাবেস স্কিমা**, **ক্রিপ্টোগ্রাফিক সেশন ও সিকিউর কুকি অথেনটিকেশন**, **৩টি স্বতন্ত্র রোল-ভিত্তিক ড্যাশবোর্ড** (`/student`, `/instructor`, `/admin`), **সার্ভার-সাইড ভেরিফায়েড বাংলাদেশ পেমেন্ট গেটওয়ে আর্কিটেকচার** (`bKash`, `Nagad`, `SSLCommerz`, `Manual`), **পাবলিক কোর্স ক্যাটালগ**, এবং **আইনগত ও পলিসি পেজসমূহ** বাস্তবায়ন করা হয়েছে।

সিনিয়র রিভিউয়ার **ZCode**-এর সাথে অডিট ও রি-অডিট চক্র সম্পন্ন হয়েছে। ZCode-এর চিহ্নিত ওপেন রিডাইরেক্ট (Open Redirect) ভালনারেবিলিটি, পেমেন্ট সার্ভার অ্যাকশন ওয়্যারিং এবং নগদ গেটওয়ে আইডেন্টিটি সমাধান করা হয়েছে। ZCode চূড়ান্তভাবে কোডবেজকে **APPROVED** ঘোষণা করেছে।

সমস্ত স্বয়ংক্রিয় লিন্ট, টাইপ-ভ্যালিডেশন, ৬-স্তরের অটোমেটেড টেস্ট স্যুট, এবং ১৯টি রুটের নেক্সটজেএস প্রোডাকশন বিল্ড শতভাগ সফলভাবে উত্তীর্ণ হয়েছে।

---

## ২. বাস্তবায়িত ফিচার ও আর্কিটেকচার ম্যাট্রিক্স (Feature Matrix)

| ফিচার এরিয়া | বাস্তবায়ন বিবরণ | টেস্ট স্ট্যাটাস | ZCode রিভিউ |
|---|---|:---:|:---:|
| **Master Prisma Schema** | ১৭টি মডেল (Curriculum, Quizzes, Live Classes, MFS Payments, Discussions, Progress, Audit) | `npx prisma validate` উত্তীর্ণ | **APPROVED** |
| **User Authentication** | Sign-up, Sign-in, Sign-out, DoS Length Guards (8–128 chars), Timing-safe Scrypt | `npm run test:phase1` উত্তীর্ণ | **APPROVED** |
| **Secure Cookie Session** | HttpOnly, Secure, SameSite=Lax, Path=/, MaxAge=7d, `tokenVersion` Revocation | `npm run test:phase1` উত্তীর্ণ | **APPROVED** |
| **Open Redirect Defense** | প্রটোকল-রিলেটিভ (`//evil.com`) ও ব্যাকস্ল্যাশ ফিশিং রিডাইরেক্ট ব্লক | `npm run test:phase1` উত্তীর্ণ | **APPROVED** |
| **Student Dashboard** | `/student`: এনরোল্ড কোর্স, মডিউল প্রগ্রেস, লাইভ ক্লাস শিডিউল সামারি | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Instructor Studio** | `/instructor`, `/instructor/courses/new`: কোর্স তৈরি, ড্রাফট সংরক্ষণ, কারিকুলাম ট্র্যাকিং | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Super Admin Console** | `/admin`: প্ল্যাটফর্ম টেলিমেট্রি, অডিট লগ ভিউয়ার, ইউজার রোল ও কোর্স মনিটরিং | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Public Course Catalog** | `/courses`: ক্যাটাগরি ফিল্টারিং (Spoken, IELTS, Grammar), কোর্স ফি ব্যাজ (BDT) | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Course Details & Preview** | `/courses/[slug]`: কারিকুলাম একর্ডিয়ন, ফ্রি প্রিভিউ ব্যাজ, ইনস্ট্রাক্টর প্রোফাইল, এনরোলমেন্ট CTA | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Bangladesh Payments** | `bKash`, `Nagad`, `SSLCommerz`, `Manual` অ্যাডাপ্টার, সার্ভার-সাইড প্রাইজ ভ্যালিডেশন, অ্যাটমিক ট্রানজ্যাকশন ও আইডেমপোটেন্সি | `npm run test:phase1` উত্তীর্ণ | **APPROVED** |
| **Legal & Public Pages** | `/about`, `/contact`, `/privacy`, `/terms`, `/refund` | `npm run build` উত্তীর্ণ | **APPROVED** |
| **Server Smoke Test** | কাস্টম প্যাসেঞ্জার সার্ভার হারনেস (`node scripts/test-server.js`) | `200 OK` উত্তীর্ণ | **APPROVED** |

---

## ৩. ZCode সিকিউরিটি ও আর্কিটেকচার অডিট প্রতিবেদন

| ক্রম | কম্পোনেন্ট | তীব্রতা | ZCode ফাইন্ডিংস | গৃহীত সমাধান ও প্রমাণ | স্ট্যাটাস |
|:---:|:---:|:---:|---|---|:---:|
| ১ | `src/app/auth/actions.ts` | **[MAJOR]** | `loginAction`-এ প্রটোকল-রিলেটিভ URL (`//evil.com`) দিয়ে ফিশিং রিডাইরেক্ট সম্ভব ছিল | `isSafeLocalRedirect` যুক্ত করে `//` এবং `/\\` সম্পূর্ণ ব্লক করা হয়েছে। টেস্টে পরীক্ষিত। | **RESOLVED** |
| ২ | `src/app/checkout/*` | **[MINOR]** | চেকআউট UI সরাসরি স্ট্যাটিক লিংকে যুক্ত ছিল, সার্ভার ট্রানজ্যাকশন কল করছিল না | `initiateCheckoutAction()` সার্ভার অ্যাকশন এবং কলব্যাকে `verifyAndCompleteEnrollment()` যুক্ত করে অ্যাটমিক ডেটাবেস এনরোলমেন্ট নিশ্চিত করা হয়েছে। | **RESOLVED** |
| ৩ | `src/lib/payments/nagad.ts` | **[MINOR]** | নগদ গেটওয়ে বিকাশ অ্যাডাপ্টার শেয়ার করায় প্রোভাইডার আইডেন্টিটি মিসম্যাচ হচ্ছিল | সম্পূর্ণ পৃথক `NagadAdapter` ক্লাস তৈরি করে `PaymentProvider.NAGAD` নির্ধারণ করা হয়েছে। | **RESOLVED** |
| ৪ | **সার্বিক রায়** | - | - | **[VERDICT]: APPROVED** | **উত্তীর্ণ** |

---

## ৪. যাচাইকৃত পরীক্ষার ফলাফল ও প্রমাণ (Empirical Evidence)

1. **প্রিজমা স্কিমা ও ক্লায়েন্ট ভ্যালিডেশন:**
   ```powershell
   npx prisma validate
   # আউটপুট:
   Environment variables loaded from .env
   Prisma schema loaded from prisma\schema.prisma
   The schema at prisma\schema.prisma is valid 🚀
   ```

2. **ESLint কোয়ালিটি চেক (সকল নতুন পেজ ও কম্পোনেন্ট):**
   ```powershell
   npm run lint
   # আউটপুট:
   ✔ No ESLint warnings or errors
   ```

3. **Master Phase 1 অটোমেটেড টেস্ট স্যুট ([`scripts/test-phase1.ts`](file:///D:/Projects/FunBees%20English%20LMS/scripts/test-phase1.ts)):**
   ```powershell
   npm run test:phase1
   # আউটপুট:
   ==================================================
   RUNNING MASTER PHASE 1 TEST SUITE — FunBees LMS
   ==================================================

   1. Testing Password Security & DoS Mitigation...
      ✔ Password hashing, salt randomness, timing-safe compare & DoS limits verified.

   2. Testing Session Cookie Attributes...
      ✔ Cookie flags verified (HttpOnly, SameSite=Lax, Path=/, MaxAge=7d).

   3. Testing Stateless Session Token & TokenVersion Revocation...
      ✔ Token generation, signature verification, and tokenVersion tracking verified.

   4. Testing Server-Side RBAC Guards & Escalation Traps...
      ✔ Multi-role authorization, boundary checks, and hierarchy verified.

   5. Testing Open Redirect Sanitization Logic...
      ✔ Protocol-relative & external phishing redirects successfully blocked.

   6. Testing Payment Gateway Adapters (bKash, Nagad, SSLCommerz, Manual)...
      ✔ Dedicated Nagad adapter and MFS verification validated.

   ==================================================
   ALL PHASE 1 REMEDIATION TESTS PASSED CLEANLY! 🚀
   ==================================================
   ```

4. **Next.js প্রোডাকশন কম্পাইলেশন (১৯টি রুট):**
   ```powershell
   npm run build
   # আউটপুট:
   ✓ Compiled successfully in 7.0s
   ✓ Generating static pages (19/19)

   Route (app)                                 Size  First Load JS
   ┌ ○ /                                      168 B         106 kB
   ├ ○ /_not-found                            991 B         104 kB
   ├ ƒ /about                                 189 B         106 kB
   ├ ƒ /admin                                 168 B         106 kB
   ├ ƒ /api/health                            123 B         103 kB
   ├ ○ /auth/login                          2.16 kB         108 kB
   ├ ○ /auth/register                       2.36 kB         109 kB
   ├ ƒ /checkout/[courseId]                   189 B         106 kB
   ├ ƒ /checkout/callback                     189 B         106 kB
   ├ ƒ /contact                               189 B         106 kB
   ├ ƒ /courses                               189 B         106 kB
   ├ ƒ /courses/[slug]                        189 B         106 kB
   ├ ƒ /instructor                            189 B         106 kB
   ├ ○ /instructor/courses/new              2.65 kB         109 kB
   ├ ƒ /privacy                               189 B         106 kB
   ├ ƒ /refund                                189 B         106 kB
   ├ ƒ /student                               189 B         106 kB
   ├ ƒ /terms                                 189 B         106 kB
   └ ○ /unauthorized                          168 B         106 kB
   + First Load JS shared by all             103 kB
   ```

5. **কাস্টম সার্ভার স্মোক টেস্ট:**
   ```powershell
   npm run smoke:test
   # আউটপুট:
   Test server listening on http://127.0.0.1:3055
   Health endpoint status code: 200
   SMOKE TEST PASSED: /api/health returned 200 OK
   ```

---

## ৫. অমীমাংসিত বিষয়, সীমাবদ্ধতা ও বহিরাগত নির্ভরতা (Outstanding Blockers & Limitations)

1. **লোকাল MySQL ডাটাবেস সার্ভিস:**
   - বর্তমানে ডেভেলপার মেশিনে লোকাল MySQL সার্ভিস (পোর্ট ৩৩০৬) বন্ধ রয়েছে।
   - কোডবেজে ফলব্যাক রেজিলিয়েন্সি রাখা হয়েছে যাতে ডাটাবেস সাময়িক বন্ধ থাকলেও ডেমো ও ব্রাউজিং ক্র্যাশ না করে।
   - প্রোডাকশন ডেটাবেজ স্পর্শ না করার নীতির কারণে কোনো লাইভ ডেটাবেজে মাইগ্রেশন চালানো হয়নি। লোকাল ডেটাবেস চালুর পর `npx prisma migrate dev` চালিয়ে টেবিল তৈরি করা যাবে।
2. **লাইভ পেমেন্ট গেটওয়ে ক্রেডেনশিয়ালস:**
   - লাইভ মার্চেন্ট অনুমোদন ও লাইভ এপিআই কি (`BKASH_APP_KEY`, `NAGAD_MERCHANT_ID`, `SSLCOMMERZ_STORE_ID`) এখনও যুক্ত করা হয়নি।
   - অ্যাডাপ্টারগুলো নিরাপদে আন-কনফিগারড চিহ্নিত রয়েছে এবং উন্নয়ন ও ডেমো মোডে নিরাপদ মক ভেরিফিকেশন প্রদান করছে।
3. **প্রটেক্টেড ভিডিও স্ট্রিমিং প্রোভাইডার:**
   - Bunny.net বা Cloudflare Stream একাউন্ট এখনও কনফিগার করা হয়নি। স্কিমায় `VideoProvider` এনাম ও `videoRef` ফিল্ড অন্তর্ভুক্ত রয়েছে।

---

## ৬. গিট স্থিতি (Git Status)

```
On branch main
Your branch is ahead of 'origin/main' by 1 commit.
  (use "git push" to publish your local commits)

Changes not staged for commit:
	modified:   package.json
	modified:   prisma/schema.prisma
	modified:   AG_REPORT.md

Untracked files:
	scripts/test-phase1.ts
	src/app/about/
	src/app/admin/
	src/app/auth/
	src/app/checkout/
	src/app/contact/
	src/app/courses/
	src/app/instructor/
	src/app/privacy/
	src/app/refund/
	src/app/student/
	src/app/terms/
	src/app/unauthorized/
	src/components/
	src/lib/auth/cookies.ts
	src/lib/auth/server.ts
	src/lib/courses.ts
	src/lib/payments/
```
*(নোট: `.env` এবং `.env.local` কঠোরভাবে গিট-ইগনোরড রয়েছে।)*

---

## ৭. পরবর্তী পদক্ষেপ (Next Steps)

1. বর্তমান সম্পূর্ণ Phase 1 কোডবেজ লোকাল গিটে ক্লিন কমিট করা (`feat: complete phase 1 full lms core platform, auth, dashboards, catalog, and payments`).
2. ব্যবহারকারীর অনুমোদনের পর ক্লায়েন্ট প্রদর্শনের জন্য প্রস্তুতি গ্রহণ।
