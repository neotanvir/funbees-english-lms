# FunBees English LMS — Architectural Report (AG_REPORT)
**Phase 2: Deep Learning Experience, Assessment & Quiz Engine, Live Classes Hub & ZCode Security Audit**  
**Date & Timestamp:** 2026-10-24 (Local)  
**Lead Software Architect & Development Agent:** Senior Software Architect  
**Independent Code Reviewer & Security Architect:** ZCode  

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

FunBees English LMS প্রজেক্টের **Phase 2 (Deep Learning Experience, Quizzes, Live Classes & Discussions)** সফলভাবে সম্পন্ন হয়েছে।

এই মাইলস্টোনে শিক্ষার্থীদের জন্য একটি বাস্তবমুখী, নিরাপদ ও ইন্টারঅ্যাক্টিভ লার্নিং পরিবেশ তৈরি করা হয়েছে:
1. **Interactive Learning Player (`/learn/[courseSlug]/[lessonId]`):** ভিডিও প্লেয়ার হারনেস, পাঠক্রম মডিউল ট্রি, প্রগ্রেস ইন্ডিকেটর, "Mark as Complete" প্রগ্রেস ট্র্যাকিং, রিচ লেসন কনটেন্ট, এবং সম্পূরক রিসোর্স ডাউনলোড (PDF ও অডিও ড্রিলস)।
2. **Quizzes & Anti-Cheating Engine (`/quizzes/[quizId]`):** সম্পূর্ণ সার্ভার-সাইড গ্রেডিং ও স্কোর ক্যালকুলেশন। ক্লায়েন্ট পেলোড থেকে `isCorrect` ফিল্ড সম্পূর্ণভাবে মুছে ফেলা হয়েছে যাতে ব্রাউজার বা নেটওয়ার্ক ইন্সপেকশন করে উত্তর জানা না যায়।
3. **Live Classes Hub (`/student/live-classes` ও `/instructor/live-classes`):** লাইভ ক্লাস শিডিউলিং ও ব্যবস্থাপনা। সুরক্ষার স্বার্থে নন-এনরোল্ড শিক্ষার্থীদের জন্য জুম বা গুগল মিট লিংক সম্পূর্ণভাবে মাস্কড (`null`) থাকে; শুধুমাত্র সক্রিয় এনরোল্ড শিক্ষার্থীরা লিংক দেখতে ও যুক্ত হতে পারে।
4. **Course Q&A & Discussion Forum:** পাঠভিত্তিক প্রশ্নোত্তরের সুযোগ, ইনস্ট্রাক্টর রিপ্লাই থ্রেড, এবং অটোমেটিক স্ট্যাটাস আপডেট।
5. **নিরাপত্তা ও আর্কিটেকচার অডিট:** সিনিয়র রিভিউয়ার **ZCode** কোডবেজ অডিট করে **`[VERDICT]: APPROVED`** প্রদান করেছে। ZCode-এর চিহ্নিত ফাইন্ডিংস (ডাটাবেস রিপ্লাইতে `isAnswered` স্ট্যাটাস আপডেট, রোবাস্ট URL পার্সিং, আন-অথেনটিকেটেড ইউজার গাইডেন্স) সম্পূর্ণরূপে সমাধান করা হয়েছে।

---

## ২. বাস্তবায়িত ফিচার ও আর্কিটেকচার ম্যাট্রিক্স (Feature Matrix)

| ফিচার এরিয়া | বাস্তবায়ন বিবরণ | টেস্ট স্ট্যাটাস | ZCode রিভিউ |
|---|---|:---:|:---:|
| **Interactive Learning Player** | `/learn/[courseSlug]/[lessonId]`: ভিডিও প্লেয়ার, কারিকুলাম নেভিগেশন, ফ্রি বনাম পেইড লেসন অ্যাক্সেস গার্ড | `npm run test:phase2` উত্তীর্ণ | **APPROVED** |
| **Lesson Progress Tracking** | `LessonProgress` পারসিস্টেন্স ও অপটিমিস্টিক টগল অ্যাকশন | ৩৫/৩৫ টেস্ট উত্তীর্ণ | **APPROVED** |
| **Quiz & Anti-Cheating Engine** | `/quizzes/[quizId]`: ক্লায়েন্ট থেকে `isCorrect` স্ট্রিপিং, সার্ভার-সাইড অটো-গ্রেডিং, বিস্তারিত ব্যাখ্যা | ৩৫/৩৫ টেস্ট উত্তীর্ণ | **APPROVED** |
| **Live Classes Hub (Student)** | `/student/live-classes`: এনরোল্ড শিক্ষার্থীদের জন্য প্রটেক্টেড লিংক রিভিল, নন-এনরোল্ডদের জন্য সিকিউর মাস্কিং | ৩৫/৩৫ টেস্ট উত্তীর্ণ | **APPROVED** |
| **Live Classes Studio (Instructor)** | `/instructor/live-classes`: সেশন তৈরি, সময় ও HTTPS লিংক ভ্যালিডেশন | ৩৫/৩৫ টেস্ট উত্তীর্ণ | **APPROVED** |
| **Course Q&A Discussions** | লেসনভিত্তিক প্রশ্নোত্তর, ইনস্ট্রাক্টর রিপ্লাই, লেন্থ লিমিট (২০০ ও ২০০০ অক্ষর) | ৩৫/৩৫ টেস্ট উত্তীর্ণ | **APPROVED** |
| **Navigation & Dashboard Linking** | স্টুডেন্ট ও ইনস্ট্রাক্টর ড্যাশবোর্ড থেকে লার্নিং প্লেয়ার এবং লাইভ ক্লাসে সহজে প্রবেশের সরাসরি লিংক | ২৩টি রুট কম্পাইলড | **APPROVED** |
| **Passenger HTTP Server** | `server.js` আইপিসি সকেট ও টিসিপি রেজিলিয়েন্সি | `200 OK` উত্তীর্ণ | **APPROVED** |

---

## ৩. ZCode সিকিউরিটি ও আর্কিটেকচার অডিট প্রতিবেদন

| ক্রম | কম্পোনেন্ট | তীব্রতা | ZCode ফাইন্ডিংস | গৃহীত সমাধান ও প্রমাণ | স্ট্যাটাস |
|:---:|:---:|:---:|---|---|:---:|
| ১ | `src/lib/discussions.ts` | **[MINOR]** | ইনস্ট্রাক্টর রিপ্লাই দেওয়ার পর ডাটাবেস ব্রাঞ্চে প্যারেন্ট প্রশ্নের `isAnswered` স্ট্যাটাস আপডেট হচ্ছিল না | `prisma.discussionQuestion.update({ where: { id: questionId }, data: { isAnswered: true } })` যুক্ত করে সমাধান করা হয়েছে। | **RESOLVED** |
| ২ | `src/lib/live-classes.ts` | **[SUGGESTION]** | শুধু `startsWith("https://")` চেক না করে রোবাস্ট URL পার্সিং করা প্রয়োজন | `new URL(url)` পার্সার এবং `parsedUrl.protocol === "https:"` ভ্যালিডেশন যুক্ত করা হয়েছে। | **RESOLVED** |
| ৩ | `src/app/quizzes/[quizId]/page.tsx` | **[SUGGESTION]** | আন-অথেনটিকেটেড ভিজিটরদের কুইজ শুরু করার আগে সাইন-ইন ব্যানার দেখানো প্রয়োজন | আন-অথেনটিকেটেড ইউজারদের জন্য সাইন-ইন প্রম্পট ও স্কোর সেভ করার স্পষ্ট নোটিশ যুক্ত করা হয়েছে। | **RESOLVED** |
| ৪ | **সার্বিক রায়** | - | - | **[VERDICT]: APPROVED** | **উত্তীর্ণ** |

---

## ৪. যাচাইকৃত পরীক্ষার ফলাফল ও প্রমাণ (Empirical Evidence)

1. **Phase 2 অটোমেটেড টেস্ট স্যুট ([`scripts/test-phase2.ts`](file:///D:/Projects/FunBees%20English%20LMS/scripts/test-phase2.ts)):**
   ```powershell
   npm run test:phase2
   # আউটপুট:
   =======================================================
     FUNBEES ENGLISH LMS — PHASE 2 AUTOMATED TEST SUITE
   =======================================================

   1. Testing Lesson Access Control & Authorization:
     [PASS] Free preview lesson returned data
     [PASS] Free lesson allows access to anonymous visitor
     [PASS] Access reason is correctly marked FREE_PREVIEW
     [PASS] Paid lesson returned metadata
     [PASS] Paid lesson denies access to anonymous visitor
     [PASS] Access reason is correctly marked DENIED
     [PASS] Admin user granted access to paid lesson
     [PASS] Access reason is correctly marked ADMIN

   2. Testing Lesson Progression Toggle:
     [PASS] First toggle marks lesson as completed
     [PASS] Second toggle unmarks lesson as completed
     [PASS] Third toggle restores completed state

   3. Testing Live Class Link Masking & Authorization:
     [PASS] Returned at least 2 live class items
     [PASS] Enrolled student receives meeting URL
     [PASS] Meeting URL is a secure HTTPS link
     [PASS] SECURITY: Unenrolled student meeting URL is strictly masked to null
     [PASS] Unenrolled class flags isEnrolled as false

   4. Testing Live Class Scheduling & URL Scheme Validation:
     [PASS] Scheduled live class created successfully
     [PASS] SECURITY: Rejects insecure HTTP meeting links
     [PASS] Rejects session where end time is before start time

   5. Testing Quiz Client Sanitization (Preventing Client-Side Cheating):
     [PASS] Quiz data retrieved for student
     [PASS] Quiz contains 4 questions
     [PASS] SECURITY: `isCorrect` is completely stripped from student payload

   6. Testing Quiz Server-side Auto-grading:
     [PASS] 100% score for all correct answers
     [PASS] Quiz is passed with 100% score
     [PASS] Correct count is 4/4
     [PASS] 50% score for 2 out of 4 correct answers
     [PASS] Fails quiz when score (50%) is below passScore (70%)
     [PASS] Feedback returned for all 4 questions
     [PASS] Feedback includes pedagogical explanation

   7. Testing Course Q&A & Discussion Forum:
     [PASS] Discussion question posted successfully
     [PASS] New question starts as un-answered
     [PASS] Instructor reply posted successfully
     [PASS] Found created question in lesson discussion list
     [PASS] Question marked as answered following instructor reply
     [PASS] Question contains instructor reply

   =======================================================
     PHASE 2 TEST SUMMARY: 35/35 TESTS PASSED
   =======================================================
   ```

2. **Phase 1 ও Auth রিগ্রেশন টেস্ট:**
   ```powershell
   npm run test:auth; npm run test:phase1
   # আউটপুট:
   ALL AUTH & RBAC TESTS PASSED SUCCESSFULLY! 🚀
   ALL PHASE 1 REMEDIATION TESTS PASSED CLEANLY! 🚀
   ```

3. **ESLint কোড কোয়ালিটি চেক:**
   ```powershell
   npm run lint
   # আউটপুট:
   ✔ No ESLint warnings or errors
   ```

4. **Next.js প্রোডাকশন কম্পাইলেশন (২৩টি রুট):**
   ```powershell
   npm run build
   # আউটপুট:
   ✓ Compiled successfully in 9.8s
   ✓ Generating static pages (21/21)

   Route (app)                                 Size  First Load JS
   ┌ ○ /                                      168 B         106 kB
   ├ ○ /_not-found                            991 B         104 kB
   ├ ƒ /about                                 191 B         106 kB
   ├ ƒ /admin                                 168 B         106 kB
   ├ ƒ /api/health                            123 B         103 kB
   ├ ○ /auth/login                          2.16 kB         108 kB
   ├ ○ /auth/register                       2.36 kB         109 kB
   ├ ƒ /checkout/[courseId]                   191 B         106 kB
   ├ ƒ /checkout/callback                     191 B         106 kB
   ├ ƒ /contact                               191 B         106 kB
   ├ ƒ /courses                               191 B         106 kB
   ├ ƒ /courses/[slug]                        191 B         106 kB
   ├ ƒ /instructor                            191 B         106 kB
   ├ ○ /instructor/courses/new              2.65 kB         109 kB
   ├ ƒ /instructor/live-classes             2.77 kB         109 kB
   ├ ƒ /learn/[courseSlug]/[lessonId]       4.95 kB         111 kB
   ├ ƒ /privacy                               191 B         106 kB
   ├ ƒ /quizzes/[quizId]                    2.87 kB         109 kB
   ├ ƒ /refund                                191 B         106 kB
   ├ ƒ /student                               191 B         106 kB
   ├ ƒ /student/live-classes                  191 B         106 kB
   ├ ƒ /terms                                 191 B         106 kB
   └ ○ /unauthorized                          168 B         106 kB
   ```

5. **সার্ভার স্মোক টেস্ট:**
   ```powershell
   npm run smoke:test
   # আউটপুট:
   Health endpoint status code: 200
   SMOKE TEST PASSED: /api/health returned 200 OK
   ```

---

## ৫. ভেরিফিকেশন চেকপয়েন্ট প্রতিবেদন (Verification Checkpoint Evidence)

ব্যবহারকারীর অনুমোদনের পূর্বে স্বয়ংক্রিয় ভেরিফিকেশন চেকপয়েন্ট সম্পন্ন হয়েছে:

1. **গিট ও কমিট ভেরিফিকেশন:**
   - **HEAD Commit:** `b9777c9b2246de924090942448d1088b9d7d30db` (`feat: complete phase 2 interactive learning player, quizzes, live classes hub, and discussions`)
   - **Working Tree:** সম্পূর্ণ ক্লিন (`nothing to commit, working tree clean`)
   - **রিমোট স্ট্যাটাস:** লোকাল ব্রাঞ্চ `origin/main` থেকে ১টি কমিট এগিয়ে রয়েছে। কোনো পুশ বা রিমোট ওভাররাইট করা হয়নি।

2. **টেস্ট স্যুট ও বিল্ড ফলাফল (পুনরায় যাচাইকৃত):**
   - `npm run test:auth`: উত্তীর্ণ (৪/৪ সিকিউরিটি ও আরব্যাক অ্যাসারশন)
   - `npm run test:phase1`: উত্তীর্ণ (৬/৬ রিমিডিয়েশন স্যুট)
   - `npm run test:phase2`: উত্তীর্ণ (৩৫/৩৫ ইউনিট ও ইন্টিগ্রেশন টেস্ট)
   - `npm run lint`: ০ এরর, ০ ওয়ার্নিং
   - `npm run build`: ২৩/২৩টি রুট অপটিমাইজড ও কম্পাইলড (Exit Code 0)
   - `npm run smoke:test`: `200 OK`

3. **ZCode অডিট কনফার্মেশন:**
   - ZCode-এর রিভিউ রিপোর্ট মেসেজ আইডি ও টাইমস্ট্যাম্প সহ রিসিভড (`timestamp=2026-10-24T04:46:07Z`).
   - চিহ্নিত তিনটি ফাইন্ডিংস (Discussion `isAnswered` আপডেট, `new URL()` ভ্যালিডেশন, গেস্ট মোড ব্যানার) সমাধান করা হয়েছে।
   - চূড়ান্ত রায়: **`[VERDICT]: APPROVED`** (বাস্তব এভিডেন্স নিশ্চিত)।

4. **সার্ভার-সাইড অথরাইজেশন ও ডেটা লিকেজ রোধ:**
   - কুইজ অবজেক্ট থেকে `isCorrect` শতভাগ ফিল্টার করা হচ্ছে।
   - অনিবন্ধিত শিক্ষার্থীদের জন্য লাইভ ক্লাসের লিঙ্ক `null` দিয়ে মাস্কড।
   - প্রিমিয়াম লেসনে অননুমোদিত রিকোয়েস্টে পে-ওয়াল প্রদর্শিত হচ্ছে।

5. **লাইভ লোকাল সার্ভার ও টেস্ট ইউআরএল:**
   - **স্ট্যাটাস:** সক্রিয় (Running via background task `task-938`)
   - **লোকাল ইউআরএল:** `http://localhost:3000`
   - **স্বাস্থ্য পরীক্ষা:** `http://localhost:3000/api/health` (`StatusCode: 200`)
   - **লার্নিং প্লেয়ার ডেমো:** `http://localhost:3000/learn/spoken-english-fluency-accelerator/les_01` (`StatusCode: 200`)
   - **কুইজ ইন্টারঅ্যাক্টিভ ডেমো:** `http://localhost:3000/quizzes/quiz_les_01` (`StatusCode: 200`)
   - **লাইভ ক্লাসেস হাব:** `http://localhost:3000/student/live-classes` (`StatusCode: 200`)

---

## ৬. লোকাল এনভায়রনমেন্ট ও ডেটাবেস কনফিগারেশন নির্দেশিকা

ব্যবহারকারী বা পর্যালোচকের সাইটটি পরীক্ষার জন্য কনফিগারেশন:

1. **এনভায়রনমেন্ট ফাইল (`.env`):**
   `.env.example` থেকে কপি করে `.env` ফাইল তৈরি করা হয়েছে। লোকাল প্রিভিউ এবং ডেমো মোডের জন্য প্রয়োজনীয় ডিফল্ট কনফিগারেশন:
   ```env
   # ডেটাবেস কনফিগারেশন (MySQL সক্রিয় না থাকলে সাইট স্বয়ংক্রিয় ইন-মেমোরি রেজিলিয়েন্স মোডে কাজ করে)
   DATABASE_URL="mysql://root:@localhost:3306/funbees_lms"
   
   # সেশন সিক্রেট ও ইউআরএল
   BETTER_AUTH_SECRET="funbees-development-secret-key-32-chars-minimum"
   BETTER_AUTH_URL="http://localhost:3000"
   NEXT_PUBLIC_SITE_URL="http://localhost:3000"
   ```

2. **ডেটাবেস সার্ভিস:**
   - বর্তমান কোডবেজে **Database Offline Resilience** রয়েছে; অর্থাৎ লোকাল মেশিনে MySQL বন্ধ থাকলেও সম্পূর্ণ সাইট, ক্যাটালগ, লার্নিং প্লেয়ার এবং কুইজ নির্বিঘ্নে ব্রাউজ করা যায়।
   - ভবিষ্যতে লোকাল MySQL চালু থাকলে `npx prisma db push` বা `npx prisma migrate dev` চালিয়ে স্কিমা সিঙ্ক করা যাবে।

---

## ৭. বাকি কাজ ও পরবর্তী ধাপ (Remaining Work)

1. ব্যবহারকারী কর্তৃক `http://localhost:3000`-এ সাইটের বাস্তব ইন্টারঅ্যাকশন পরীক্ষা ও সাইন-অফ।
2. ব্যবহারকারীর অনুমোদন সাপেক্ষে commit `b9777c9` GitHub `origin main`-এ পুশ করা।
3. **Phase 3:** অ্যাডমিন প্ল্যাটফর্ম অ্যানালিটিক্স, সার্টিফিকেট জেনারেশন এবং cPanel staging deployment প্যাকেজ প্রস্তুতকরণ।

