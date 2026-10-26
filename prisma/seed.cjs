/**
 * FunBees English LMS - staging seed.
 *
 * Mirrors FALLBACK_DEMO_COURSES (src/lib/courses.ts) as real rows so the catalog
 * is database-backed instead of serving the offline fallback. src/lib/courses.ts
 * only falls back when the query returns zero courses, so seeding is what flips it.
 *
 * Plain CommonJS on purpose: the host installs with --omit=dev, so tsx is absent.
 *   node prisma/seed.cjs
 *
 * Idempotent. Users and courses are upserted on their unique keys, and a course
 * that already has modules keeps its curriculum, so lesson progress survives.
 */

const { PrismaClient } = require("@prisma/client");
const { scrypt, randomBytes } = require("crypto");
const { promisify } = require("util");
const { writeFileSync } = require("fs");
const path = require("path");

const scryptAsync = promisify(scrypt);
const prisma = new PrismaClient();

// Must match src/lib/auth/password.ts exactly, or seeded users cannot sign in.
const KEY_LENGTH = 64;
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${derivedKey.toString("hex")}`;
}

// Four lessons per module, following one pedagogical pattern so every lesson
// title stays meaningful without hand-writing 76 of them.
const LESSON_PATTERN = [
  { suffix: "Core Concepts", duration: 720, isFree: false },
  { suffix: "Guided Practice", duration: 900, isFree: false },
  { suffix: "Common Mistakes", duration: 660, isFree: false },
  { suffix: "Applied Drill", duration: 840, isFree: false },
];

const SPOKEN_COURSE_MODULES = [
  {
    "title": "Foundations of Natural Pronunciation & Phonetics",
    "lessons": [
      {
        "title": "Foundations of Fluency - The Mechanics of Clear Pronunciation",
        "durationSec": 900,
        "isFree": true,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: The Mechanics of Clear Pronunciation & Phonemic Awareness\n\nWelcome to the **Complete Spoken English & Fluency Accelerator**. In this foundational lesson, Cambridge-certified trainer Tanvir Ahmad introduces the physiological sound mechanics of standard English pronunciation.\n\n---\n\n### 1. The English Sound System vs. Bengali Phonetics\nMany Bengali speakers struggle with English pronunciation not because of vocabulary limitations, but because the Bengali language lacks specific consonant points of articulation present in English:\n- **/v/ vs. /b/:** English **/v/** is a voiced labiodental fricative (top teeth lightly touching the bottom lip, creating a steady buzz). In contrast, Bengali 'ভ' is bilabial (both lips meeting).\n- **/f/ vs. /p/:** English **/f/** is voiceless labiodental. Avoid pronouncing \"fan\" as \"pan\".\n- **/w/ vs. /v/:** Rounded lips for /w/ (\"water\", \"window\") versus teeth-on-lip contact for /v/ (\"voice\", \"victory\").\n\n---\n\n### 2. The Schwa (/ə/): The Most Important Sound in English\nEnglish is a **stress-timed** language, whereas Bengali is **syllable-timed**. In unstressed syllables, vowels reduce to the neutral **schwa (/ə/)**:\n- **\"About\"** is pronounced `/əˈbaʊt/` (not *aa-bout*).\n- **\"Doctor\"** ends with `/tə/` (not *dock-tor*).\n- **\"Banana\"** is `/bəˈnæn.ə/`.\n\nMastering the schwa instantly eliminates rigid, unnatural rhythm from your speech.\n\n---\n\n### 3. Guided Shadowing Drill\nListen to the audio reference and repeat aloud immediately, matching pitch and breath pauses:\n> *\"Clear communication is not about adopting a foreign accent; it is about delivering your ideas with precision, clarity, and steady rhythm.\"*\n\n**Practice Focus:**\n1. Keep the lips relaxed.\n2. Emphasize the stressed syllables: *com-mu-ni-**CA**-tion*, *pre-**CI**-sion*, ***RHY**-thm*.\n3. Record yourself on your phone and listen back to detect syllable clipping.\n\n---\n\n### 4. Interactive Homework Exercise\n- Download the attached **FunBees Phonetic IPA Chart & Articulation Guide (PDF)**.\n- Record a 60-second voice note introducing yourself and your professional goals.\n- Share your recording in the lesson discussion forum below for tutor feedback.",
        "material": {
          "title": "FunBees-Phonetics-Articulation-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module1-phonetics-guide.pdf",
          "fileSizeBytes": 2450000
        }
      },
      {
        "title": "Foundations of Fluency - Rhythm, Word Stress & Sentence Linking",
        "durationSec": 1020,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: Rhythm, Word Stress & Sentence Linking\n\nFluency is determined by how smoothly your words connect together in continuous speech. In this lesson, we break down word-level stress and the rules of natural connected speech.\n\n---\n\n### 1. Content Words vs. Function Words\nIn spoken English, you do **not** pronounce every word with equal volume or length:\n- **Content Words (Stressed):** Nouns, main verbs, adjectives, adverbs (*\"She **bought** a **new** **laptop** **yesterday**.\"*)\n- **Function Words (Reduced/Unstressed):** Prepositions, articles, auxiliary verbs, pronouns (*\"She was **at** the **bank** **for** an **hour**.\"*)\n\n---\n\n### 2. The Three Rules of Connected Speech\nNative speakers do not pause between every word; they connect them:\n1. **Consonant to Vowel Linking:** *\"Hold on\"* sounds like *\"Hol-don\"*. *\"Check it out\"* becomes *\"Che-ki-tout\"*.\n2. **Intrusive Sounds (/j/, /w/, /r/):**\n   - After /iː/ or /eɪ/: *\"I agree\"* -> *\"I-(y)-agree\"*.\n   - After /uː/ or /oʊ/: *\"Go out\"* -> *\"Go-(w)-out\"*.\n3. **Elision (Dropping Sounds):** In fast speech, the /t/ or /d/ between two consonants is dropped: *\"next door\"* -> *\"nex-door\"*, *\"last night\"* -> *\"las-night\"*.\n\n---\n\n### 3. Sentence Linking Drill\nRead the following sentence aloud as one continuous flow of breath:\n> *\"I would have called you earlier, but I was caught up in a meeting with the overseas clients.\"*\n\nNotice how *\"would have\"* contracts to */ˈwʊd.əv/* and *\"caught up in a\"* flows seamlessly: */kɔː-tʌ-pɪ-nə/*.\n\n---\n\n### 4. Self-Assessment Task\nComplete the accompanying **Word Stress & Sentence Linking Worksheet**. Mark the primary stress on the 20 target vocabulary words before your next live class session.",
        "material": {
          "title": "Word-Stress-and-Sentence-Linking-Worksheet.pdf",
          "fileUrl": "/materials/spoken-english/module1-sentence-linking.pdf",
          "fileSizeBytes": 1850000
        }
      },
      {
        "title": "Foundations of Fluency - Overcoming Hesitation & Eliminating Mental Translation",
        "durationSec": 840,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: Overcoming Hesitation & Eliminating Mental Translation\n\nThe #1 reason Bangladeshi learners pause awkwardly mid-sentence is the **mental translation bottleneck**: formulating a sentence in Bengali, translating the grammar rules, and then speaking English.\n\n---\n\n### 1. The Cognitive Translation Trap\nWhen you translate from Bengali to English in real time:\n- Bengali follows **Subject-Object-Verb (SOV)**: *\"আমি ভাত খাই\"* (I rice eat).\n- English follows **Subject-Verb-Object (SVO)**: *\"I eat rice\"*.\nThis syntactic conflict causes cognitive freeze when you attempt complex professional sentences under pressure.\n\n---\n\n### 2. The Fix: Learn in Lexical Chunks\nStop memorizing isolated words. Learn fixed multi-word phrases (chunks):\n- Instead of memorizing *\"opinion\"*, learn: *\"From my perspective...\"*, *\"In my experience...\"*, *\"If you ask me...\"*.\n- Instead of memorizing *\"agree\"*, learn: *\"I couldn't agree more\"*, *\"You hit the nail on the head\"*.\n\nWhen you store language in chunks, your brain retrieves entire fluent phrases automatically without grammatical assembly.\n\n---\n\n### 3. The 3-Second Conversational Bridge\nWhen you need time to organize your thoughts during an interview or presentation, use conversational bridge phrases instead of silent pauses or vocal fillers (*\"ummm\", \"uhhh\"*):\n- *\"That is an intriguing question, let me consider that for a second...\"*\n- *\"To put that into context...\"*\n- *\"The key takeaway from that experience is...\"*\n\n---\n\n### 4. Daily Habit: Monologue Practice\nSpend 5 minutes each morning describing your immediate surroundings or your schedule for the day aloud in English. Do not stop to correct mistakes; prioritize continuous flow over perfection."
      },
      {
        "title": "Foundations of Fluency - Spontaneous Self-Introduction & Daily Conversational Mastery",
        "durationSec": 960,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Spontaneous Self-Introduction & Daily Conversational Mastery\n\nIn this final lesson of Module 1, we synthesize phonetics, linking rhythm, and chunking into a structured, compelling personal and professional introduction.\n\n---\n\n### 1. The 3-Stage Professional Introduction Blueprint\nA weak introduction sounds like a resume recital: *\"My name is... I completed my degree in... I work at...\"*.\nA compelling introduction follows the **Hook - Impact - Passion** formula:\n1. **The Hook:** Name and current role delivered with clear articulation and active tone.\n2. **The Impact (What You Solve):** Focus on what you accomplish rather than just your job title (*\"I help cross-functional engineering teams communicate technical roadmaps clearly.\"*).\n3. **The Engagement Question:** Throw the conversation back to your listener (*\"What has your team's focus been this quarter?\"*).\n\n---\n\n### 2. Conversational Pitch Sample\n> *\"Hello everyone, I'm Tanvir. Over the past five years, I've worked in corporate communications, helping university graduates develop professional English fluency. Outside of coaching, I'm passionate about cognitive linguistics and curriculum design. It's fantastic to connect with everyone here today.\"*\n\n---\n\n### 3. Module 1 Synthesis Checklist\nBefore taking the Module 1 Comprehension Quiz:\n- [x] Can you differentiate /v/ and /b/ without teeth hesitation?\n- [x] Are you applying the schwa (/ə/) in unstressed syllables?\n- [x] Are you using at least 3 conversational bridge phrases instead of awkward silences?\n- [x] Have you drafted and spoken aloud your 60-second introduction using the 3-part blueprint?\n\nProceed to the **Module 1 Mastery Quiz** to unlock your progression towards the verified FunBees certificate."
      }
    ]
  },
  {
    "title": "Overcoming Hesitation & Fluency Conditioning",
    "lessons": [
      {
        "title": "Overcoming Hesitation - The 3-Second Response Rule & Tactical Fillers",
        "durationSec": 880,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: The 3-Second Response Rule & Tactical Fillers\n\nSpeaking hesitation is rarely a vocabulary problem—it is an anxiety-driven processing stall. In this lesson, we train your reflexes to respond within 3 seconds using tactical native-speaker fillers.\n\n---\n\n### 1. The Anatomy of Speaking Hesitation\nWhen a question is posed in English, hesitant speakers spend 4-6 seconds internally debating whether their grammar is flawless. During this silence, listeners perceive uncertainty or lack of confidence.\n- Native speakers do not pause silently; they vocalize their cognitive processing using structured filler phrases.\n- Fillers are **not** sloppy slang when used deliberately: they signal active engagement and buy critical seconds to organize your key ideas.\n\n---\n\n### 2. The 3-Second Response Sequence\n1. **Second 1: Physical Reset:** Inhale through the nose, drop tension from the shoulders, maintain gentle eye contact.\n2. **Second 2: Acknowledge & Echo:** Validate the speaker's prompt (*\"That's a very practical question...\", \"Looking closely at that scenario...\"*).\n3. **Second 3: Deploy the Bridge:** Commit to a direction (*\"There are really two distinct angles to consider here.\"*).\n\n---\n\n### 3. Tactical Fillers Toolkit (Categorized)\n- **Clarifying thoughts:** *\"To put that into perspective...\"*, *\"What I mean to say is...\"*\n- **Buying time professionally:** *\"That's an interesting line of thought—let me address that directly.\"*\n- **Expressing nuanced viewpoints:** *\"From where I stand on this issue...\"*, *\"Speaking strictly from personal experience...\"*\n\n---\n\n### 4. Rapid-Fire Drills\nPractice answering these prompts out loud immediately without a single second of silence:\n1. *\"What is the most rewarding aspect of your day-to-day work?\"*\n2. *\"How do you handle unforeseen delays in a critical project?\"*\n\nDownload the **Tactical Fillers Cheat Sheet** below to keep beside your workstation.",
        "material": {
          "title": "Module2-Tactical-Fillers-Cheat-Sheet.pdf",
          "fileUrl": "/materials/spoken-english/module2-tactical-fillers.pdf",
          "fileSizeBytes": 1240000
        }
      },
      {
        "title": "Conversational Architecture - Active Listening & Turn-Taking Patterns",
        "durationSec": 940,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: Active Listening & Conversational Turn-Taking Patterns\n\nA conversation is not two alternating monologues—it is a collaborative dance. In this lesson, we master turn-taking dynamics, subtle interjections, and empathetic backchanneling.\n\n---\n\n### 1. The Power of Backchanneling\nBackchanneling refers to short verbal and vocal signals that confirm you are listening attentively without interrupting the speaker's train of thought:\n- **Agreement:** *\"Exactly\"*, *\"Precisely\"*, *\"Without a doubt\"*.\n- **Empathetic validation:** *\"That makes complete sense\"*, *\"I can imagine that was tough\"*.\n- **Surprise/Intrigue:** *\"Is that right?\"*, *\"No way, really?\"*.\n\n---\n\n### 2. Turn-Taking: Taking and Passing the Floor\nFluent speakers manage conversational flow with verbal handoffs:\n- **Yielding the floor politely:** *\"I've shared my thoughts, but I'd love to hear how you see it.\"*\n- **Claiming the floor gracefully:** *\"If I could build on that point for just a second...\"*, *\"That actually reminds me of a similar challenge we faced.\"*\n- **Preventing interruptions tactfully:** *\"Give me just thirty seconds to wrap up this thought, and then I'll pass it over to you.\"*\n\n---\n\n### 3. Guided Dialogue Breakdown\nAnalyze the following natural exchange:\n> **Speaker A:** *\"We've been reviewing the quarterly targets, and the client onboarding timeline looks quite tight.\"*  \n> **Speaker B:** *\"Right, absolutely. If I could jump in—did the marketing team supply the localized copy yet?\"*  \n> **Speaker A:** *\"Not yet, that's precisely the bottleneck.\"*\n\nNotice how Speaker B validates first (*\"Right, absolutely\"*) before asking permission to interject.\n\n---\n\n### 4. Practice Assignment\nRecord a 2-minute simulated dialogue playing both roles in a product planning discussion using target turn-taking markers.",
        "material": {
          "title": "Module2-Conversational-Turn-Taking-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module2-turn-taking-guide.pdf",
          "fileSizeBytes": 1150000
        }
      },
      {
        "title": "Speech Flow Engineering - Natural Sentence Connectors & Linking Phrases",
        "durationSec": 860,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: Speech Flow Engineering: Connectors & Linking Phrases\n\nStaccato speech (speaking in short, fragmented sentences) makes you sound robotic and less convincing. In this lesson, we engineer smooth transitional flow between complex ideas.\n\n---\n\n### 1. Upgrading Simple Connectors\nStop relying exclusively on *\"and\"*, *\"but\"*, and *\"because\"*. Upgrade to native-cadence discourse markers:\n- Instead of *\"and also\"*: *\"Furthermore\"*, *\"On top of that\"*, *\"Not to mention...\"*\n- Instead of *\"but\"*: *\"Having said that\"*, *\"On the flip side\"*, *\"Nonetheless\"*\n- Instead of *\"so\"*: *\"Consequently\"*, *\"As a direct result\"*, *\"This in turn means...\"*\n\n---\n\n### 2. The Cadence of Concession\nA hallmark of sophisticated English fluency is the ability to concede a point before reinforcing your own:\n> *\"Admittedly, the initial investment is substantial. Having said that, the long-term efficiency gains far outweigh the preliminary cost.\"*\n\nPattern: **[Admittedly, X] + [Having said that, Y]** gives your speech instant executive polish.\n\n---\n\n### 3. Sentence Flow Drill\nTransform these 3 disjointed sentences into one smooth, articulate sentence:\n- *Our servers crashed.*\n- *Customers were frustrated.*\n- *We deployed a hotfix within fifteen minutes.*\n\n**Model Solution:**  \n*\"Although our primary servers experienced an unexpected outage that frustrated several active users, we managed to mitigate further downtime by deploying a hotfix within fifteen minutes.\"*\n\n---\n\n### 4. Self-Assessment Worksheet\nDownload and complete the **Speech Flow Engineering Worksheet**. Practice reading the 10 connected speech passages aloud with steady vocal projection.",
        "material": {
          "title": "Module2-Speech-Flow-Connectors-Worksheet.pdf",
          "fileUrl": "/materials/spoken-english/module2-speech-flow-worksheet.pdf",
          "fileSizeBytes": 1320000
        }
      },
      {
        "title": "Fluency Conditioning - Rapid-Fire Conversational Q&A Drills",
        "durationSec": 920,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Fluency Conditioning: Rapid-Fire Q&A Speed Drills\n\nFluency is built like athletic muscle memory: under timed pressure with repetition. In this capstone lesson of Module 2, you participate in intensive speed drills designed to eliminate stuttering.\n\n---\n\n### 1. The PEEL Response Framework\nWhen responding under timed constraints, adhere strictly to the PEEL structure:\n- **P (Point):** Direct answer in one crisp sentence.\n- **E (Explanation):** The core reasoning behind your point.\n- **E (Example):** A specific, concrete illustration or mini-story.\n- **L (Link):** A concluding wrap-up tying back to the original topic.\n\n---\n\n### 2. Error-Resilience Training\nWhat separates fluent speakers from beginners is not making zero mistakes—it is **error resilience**:\n- Never stop mid-sentence to apologize: *\"Sorry, my grammar is bad\"*. This breaks conversational momentum.\n- Simply recast your phrase smoothly: *\"Rather, what I should say is...\"* and proceed confidently.\n\n---\n\n### 3. The 45-Second Fluency Sprint\nSet a timer for 45 seconds for each prompt below. Speak continuously until the buzzer sounds without pausing for longer than two seconds:\n1. *\"Describe a book, movie, or mentor that altered your perspective on success.\"*\n2. *\"If you could redesign the public transit system in Dhaka, where would you start?\"*\n3. *\"Why is emotional intelligence as critical as technical competence in modern careers?\"*\n\n---\n\n### 4. Module 2 Capstone Review\nComplete the comprehension checklist in your learner portal and submit your recorded PEEL drill for peer review in the community feed.",
        "material": {
          "title": "Module2-Fluency-Speed-Drills-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module2-fluency-speed-drills.pdf",
          "fileSizeBytes": 1480000
        }
      }
    ]
  },
  {
    "title": "Daily Conversational Idioms & Colloquial Phrasal Verbs",
    "lessons": [
      {
        "title": "Essential Phrasal Verbs - Separable vs. Inseparable in Casual Speech",
        "durationSec": 890,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: Essential Phrasal Verbs: Separable vs. Inseparable\n\nNative speakers favor phrasal verbs in daily conversation over formal single-word Latin verbs. Understanding their mechanics unlocks true conversational naturalness.\n\n---\n\n### 1. Phrasal Verbs vs. Academic Verbs\nCompare how native speakers naturally converse versus textbook phrasing:\n- Formal: *\"We must **postpone** the meeting and **investigate** the error.\"*\n- Natural: *\"We need to **call off** the meeting and **look into** the bug.\"*\n- Formal: *\"He **resembled** his father and **tolerated** the noise.\"*\n- Natural: *\"He **takes after** his dad and **put up with** the noise.\"*\n\n---\n\n### 2. Separable vs. Inseparable Rules\n- **Separable Phrasal Verbs:** The object can sit between the verb and particle.\n  - *\"Turn off the light\"* OR *\"Turn the light off\"*.\n  - **Crucial Rule:** When using a pronoun, you **must** separate them: *\"Turn it off\"* (NEVER *\"Turn off it\"*).\n- **Inseparable Phrasal Verbs:** The verb and particle must stay together regardless:\n  - *\"I ran into him yesterday\"* (NEVER *\"I ran him into\"*).\n  - *\"She takes after her mother\"*.\n\n---\n\n### 3. Top 15 Casual Conversational Phrasal Verbs\n1. **Bring up:** Mention a topic (*\"Don't bring up the budget during lunch.\"*)\n2. **Figure out:** Solve or understand (*\"We will figure out a viable workaround.\"*)\n3. **Catch up on:** Reconnect or get up to date (*\"Let's grab coffee to catch up on life.\"*)\n4. **Call off:** Cancel (*\"They called off the outdoor event due to rain.\"*)\n5. **Back out of:** Withdraw from a commitment (*\"He backed out of the agreement at the eleventh hour.\"*)\n\n---\n\n### 4. Application Exercise\nRewrite the 10 provided formal sentences into authentic spoken English using the **Phrasal Verbs Reference Handbook**.",
        "material": {
          "title": "Module3-Phrasal-Verbs-Handbook.pdf",
          "fileUrl": "/materials/spoken-english/module3-phrasal-verbs.pdf",
          "fileSizeBytes": 1820000
        }
      },
      {
        "title": "Authentic Everyday Idioms & Cultural Nuances in Modern English",
        "durationSec": 910,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: Everyday Idioms & Cultural Nuances in Modern English\n\nIdioms enrich your conversational palette, but using outdated idioms (*\"raining cats and dogs\"*) marks you as unnatural. In this lesson, we study idioms modern native speakers use daily.\n\n---\n\n### 1. Modern Idioms in Daily Conversation\n- **\"Hit the ground running\":** To start an activity immediately with high energy and full competence.\n  - *\"As soon as the new developer joined, she hit the ground running.\"*\n- **\"Bite the bullet\":** To face an unpleasant situation with courage because it is unavoidable.\n  - *\"I dread going to the dentist, but I'll just have to bite the bullet.\"*\n- **\"Touch base\":** To make brief contact to update or align on progress.\n  - *\"Let's touch base on Friday afternoon before the weekend.\"*\n- **\"Cut corners\":** To do something poorly or cheaply to save time or money.\n  - *\"We cannot afford to cut corners when it comes to customer security.\"*\n- **\"Back to the drawing board\":** To restart after an initial attempt fails.\n  - *\"The prototype didn't hold up in stress testing, so it's back to the drawing board.\"*\n\n---\n\n### 2. Contextual Nuance: Literal vs. Figurative Boundary\nNever translate cultural Bengali idioms literally into English (e.g., *\"eating air\"*). Instead, map the emotional essence:\n- Bengali: *\"মাথায় হাত\"* -> English: *\"I was at my wit's end\"* or *\"I felt completely overwhelmed\"*.\n- Bengali: *\"গাছে কাঁঠাল গোঁফে তেল\"* -> English: *\"Don't count your chickens before they hatch\"*.\n\n---\n\n### 3. Dialogue Immersion\nRead aloud this dialogue, noting the natural idiomatic rhythm:\n> **Rahim:** *\"How is the product rollout going, Maya?\"*  \n> **Maya:** *\"Well, we ran into a few hiccups with payment gateway integration, but our lead engineer hit the nail on the head with a database patch. We're back on track!\"*\n\n---\n\n### 4. Practice Task\nIn the discussion board below, share an authentic personal anecdote using at least two modern idioms learned in this lesson.",
        "material": {
          "title": "Module3-Modern-Idioms-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module3-idioms-guide.pdf",
          "fileSizeBytes": 1450000
        }
      },
      {
        "title": "Rhythm, Tone, and Emotional Modulation in English Conversations",
        "durationSec": 850,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: Rhythm, Tone & Emotional Modulation\n\nMonotone English sounds unengaged, boring, and emotionally detached. In this lesson, we train your vocal variety, pitch inflection, and tone control.\n\n---\n\n### 1. The 3 Primary English Pitch Contours\n1. **Falling Intonation (↘):** Communicates certainty, factual assertions, and completion.\n   - *\"The report is completely finished.\"* (Pitch drops on *\"fi-nished\"*)\n2. **Rising Intonation (↗):** Expresses genuine questions, uncertainty, and seeking validation.\n   - *\"Are you coming to the team dinner tonight?\"* (Pitch rises on *\"to-night\"*)\n3. **Fall-Rise Intonation (↘↗):** Signals polite hesitation, partial agreement, or subtle warning.\n   - *\"Well, the design is good... (but I'm unsure about the font)\"*.\n\n---\n\n### 2. Emotional Modulation Drill\nSay the phrase: *\"That was an interesting proposal\"* in four distinct emotional registers:\n1. **Genuine Admiration:** Elevated pitch, warm timbre, elongated emphasis on *\"in-ter-est-ing\"*.\n2. **Polite Skepticism:** Flat tone, downward fall-rise pitch contour.\n3. **Sarcastic Dismissal:** Exaggerated melodic drop on *\"in-ter-est-ing\"*.\n4. **Neutral Professionalism:** Steady, even cadence with crisp consonant finishes.\n\n---\n\n### 3. Pausing as a Superpower\nNon-native speakers often fear silence, rushing to fill every pause. Masterful speakers utilize **dramatic micro-pauses (0.5 to 1.5 seconds)** to let profound ideas resonate:\n> *\"What we discovered during the audit... [pause] ...was that forty percent of users never completed onboarding.\"*\n\n---\n\n### 4. Audio Ear-Training Assignment\nListen to the 5 audio snippets in the portal and identify whether the speaker's emotional stance is supportive, doubtful, assertive, or diplomatic.",
        "material": {
          "title": "Module3-Tone-and-Intonation-Exercises.pdf",
          "fileUrl": "/materials/spoken-english/module3-tone-exercises.pdf",
          "fileSizeBytes": 1620000
        }
      },
      {
        "title": "Real-World Social Dialogue - Mastering Small Talk & Networking",
        "durationSec": 930,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Real-World Social Dialogue: Mastering Small Talk & Networking\n\nSmall talk is the social lubricant that unlocks friendships, mentorships, and multi-million dollar business partnerships. In this lesson, we conquer the anxiety of casual banter.\n\n---\n\n### 1. The FORD Conversational Matrix\nWhen meeting someone at an event, use the FORD framework to never run out of engaging topics:\n- **F (Family / Roots):** *\"Are you based here in Dhaka, or did you grow up elsewhere?\"*\n- **O (Occupation / Craft):** *\"What kind of problems is your team currently tackling?\"*\n- **R (Recreation / Passions):** *\"How do you typically unwind when you're off the clock?\"*\n- **D (Dreams / Ambitions):** *\"Where do you see your industry heading over the next five years?\"*\n\n---\n\n### 2. Moving Past the Weather: The Question-Ping Technique\nAvoid closed Yes/No dead ends. Always follow an answer with an open-ended ping:\n- **Dead End:** *\"Did you like the keynote?\"* -> *\"Yes, it was fine.\"*\n- **Dynamic Ping:** *\"The keynote had some provocative predictions on AI—what was your main takeaway from his argument?\"*\n\n---\n\n### 3. The Graceful Exit\nLeaving a conversation smoothly without awkwardness is an essential social skill:\n> *\"It has been truly wonderful connecting with you, Sarah. I see my colleague waving from across the hall, so I should let you mingle. Let's make sure to connect on LinkedIn before the evening wraps up!\"*\n\n---\n\n### 4. Roleplay Exercise\nPractice delivering the opening 90 seconds of a networking introduction following the FORD matrix. Review the grading rubric in the attached guide.",
        "material": {
          "title": "Module3-Networking-Small-Talk-Playbook.pdf",
          "fileUrl": "/materials/spoken-english/module3-small-talk-playbook.pdf",
          "fileSizeBytes": 1350000
        }
      }
    ]
  },
  {
    "title": "Professional Workplace Communication & Presentation Skills",
    "lessons": [
      {
        "title": "Register Shifting - Navigating Formal vs. Informal Corporate Discourse",
        "durationSec": 910,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: Register Shifting in Corporate Discourse\n\nRegister refers to the degree of formality in your speech and writing. Using the wrong register can make you sound either unprofessionally casual or comically stiff and archaic.\n\n---\n\n### 1. The Three Corporate Registers\n1. **Informal / Conversational (1:1 with peers, team Slack):**\n   - *\"Hey team, quick heads up: the staging environment is acting up. Let me know if you run into any hiccups.\"*\n2. **Consultative / Neutral (Cross-team meetings, standard client updates):**\n   - *\"Hello everyone. We noticed a performance degradation on the staging cluster this morning. The devops team is investigating the root cause.\"*\n3. **Formal / Executive (Board presentations, high-stakes enterprise proposals):**\n   - *\"Distinguished stakeholders, please be advised that our technical infrastructure encountered a temporary latency surge, which has since been fully contained.\"*\n\n---\n\n### 2. Hedging: Politeness Without Subservience\nBengali learners often oscillate between harsh commands (*\"Do this now\"*) and overly apologetic groveling (*\"Sorry sir, extremely sorry to disturb your precious time\"*).\nUse **hedging** to convey confident, polite parity:\n- Instead of *\"You must sign this\"*: *\"Could you kindly review and execute the agreement when you get a chance?\"*\n- Instead of *\"I want to say something\"*: *\"I'd like to share a brief perspective on that metric, if I may.\"*\n\n---\n\n### 3. Register Calibration Matrix\nReview the attached **Corporate Register Matrix** comparing 30 everyday business expressions across informal, consultative, and executive registers.\n\n---\n\n### 4. Practical Rewrite Challenge\nRewrite 5 overly aggressive email drafts into diplomatic consultative English and post your revisions in the lesson discussion.",
        "material": {
          "title": "Module4-Corporate-Register-Matrix.pdf",
          "fileUrl": "/materials/spoken-english/module4-register-matrix.pdf",
          "fileSizeBytes": 1530000
        }
      },
      {
        "title": "High-Impact Meeting Participation - Voice, Clarity & Interjections",
        "durationSec": 960,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: High-Impact Meeting Participation & Assertive Voicing\n\nMany talented professionals sit silently in remote Zoom and Google Meet calls, allowing less experienced but more vocal peers to dominate decision-making. In this lesson, we reclaim your voice in meetings.\n\n---\n\n### 1. The 3 Crucial Meeting Windows\n1. **The Opening Hook (Minutes 1-5):** Speak early. Even a brief greeting or clarifying question signals that you are an active participant, breaking psychological hesitation for the rest of the call.\n2. **The Mid-Meeting Pivot (Minutes 15-30):** Summarize the debate before offering a synthesis:\n   - *\"It sounds like we are torn between two paths: rapid feature velocity versus architectural refactoring. What if we phase this out over two sprints?\"*\n3. **The Action Handoff (Final 5 minutes):** Confirm next steps:\n   - *\"Just to ensure total alignment across teams: Sarah owns the UX revisions by Thursday, and I'll deliver the API contract by Friday noon.\"*\n\n---\n\n### 2. Assertive Interjection Protocols\nWhen a meeting discussion moves rapidly without natural pauses:\n- **The Polite Cue:** *\"If I could step in with a quick data point on that...\"*\n- **The Bridge to Reality:** *\"Before we commit to that timeline, let's look at our team's available bandwidth.\"*\n- **Refocusing Derailments:** *\"That is certainly an important tangent, but in the interest of our 45-minute agenda, can we park that for next Tuesday?\"*\n\n---\n\n### 3. Vocal Projection in Remote Settings\n- Speak into your microphone with diaphragm breathing rather than shallow throat breathing.\n- Enunciate terminal consonants (*-t*, *-d*, *-k*) crisply so your voice does not get muffled by noise-suppression algorithms.\n\n---\n\n### 4. Meeting Simulation Assignment\nSimulate leading a 3-minute standup meeting update using the provided project scenario card.",
        "material": {
          "title": "Module4-Meeting-Toolkit-and-Phrases.pdf",
          "fileUrl": "/materials/spoken-english/module4-meeting-toolkit.pdf",
          "fileSizeBytes": 1710000
        }
      },
      {
        "title": "The 4-Step Executive Presentation & Pitch Framework",
        "durationSec": 1040,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: The 4-Step Executive Presentation & Pitch Framework\n\nWhether presenting to prospective investors, leadership teams, or cross-functional departments, structure dictates credibility. Master the proven 4-step executive pitch framework.\n\n---\n\n### 1. The 4-Step Presentation Architecture\n1. **The Hook (First 30 seconds):**\n   - Shock the room with an insight, metric, or relatable problem: *\"Over sixty percent of our customer inquiries drop off during checkout. Today, we present the structural solution.\"*\n2. **The Cost of Inaction (The Pain):**\n   - Make the problem urgent: *\"If left unaddressed this quarter, our projected churn rate will triple by Q4.\"*\n3. **The Strategic Solution (The Value Proposition):**\n   - Clear, concise benefits backed by 3 high-impact bullet points.\n4. **The Direct Call to Action (The Ask):**\n   - State exactly what decision or resources you need today: *\"We are requesting approval for a 4-week sprint allocation starting Monday.\"*\n\n---\n\n### 2. Signposting: Guiding the Audience Through Slides\nNever let your audience guess where you are going. Use explicit signposts:\n- *\"Turning our attention to the revenue breakdown...\"*\n- *\"This chart illustrates a compelling correlation between...\"*\n- *\"To recapitulate the core objective before we take questions...\"*\n\n---\n\n### 3. Handling Hostile or Difficult Q&A\nWhen an executive challenges your premise:\n- **Do not be defensive:** *\"Thank you for raising that valid consideration, Tariq.\"*\n- **Acknowledge boundaries:** *\"We evaluated that scenario; while it holds true under high latency conditions, our fallback cache mitigates 95% of those edge cases.\"*\n- **Decline fabrication gracefully:** *\"I want to give you exact numbers rather than an estimate. I'll follow up with the telemetry breakdown within the hour.\"*\n\n---\n\n### 4. Capstone Exercise\nDownload the **Executive Presentation Slide Deck Template** and record yourself delivering a 3-minute pitch.",
        "material": {
          "title": "Module4-Executive-Pitch-Templates.pdf",
          "fileUrl": "/materials/spoken-english/module4-pitch-templates.pdf",
          "fileSizeBytes": 2150000
        }
      },
      {
        "title": "Tactful Professional Disagreement & Diplomatic Pushback",
        "durationSec": 880,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Tactful Professional Disagreement & Diplomatic Pushback\n\nIn high-stakes corporate environments, saying *\"No, you are wrong\"* destroys relationships, while silently accepting flawed plans ruins projects. Diplomatic pushback is the mark of mature leadership.\n\n---\n\n### 1. The 3-Tier Diplomatic Softening Technique\nBefore stating your disagreement, establish shared goals:\n1. **Validate Intent:** *\"I understand why expediting this launch is critical for market share.\"*\n2. **Frame the Constraint Professionally:** *\"However, my concern is that skipping QA regression testing introduces catastrophic production downtime risks.\"*\n3. **Offer the Constructive Alternative:** *\"Could we instead launch a closed beta to ten key enterprise clients next week, while staging the broader public release for the following month?\"*\n\n---\n\n### 2. High-EQ Diplomatic Phrases\n- *\"I see the value in that direction, though from an engineering perspective, there's a significant maintenance overhead.\"*\n- *\"I'm hesitant to commit our team to that timeline without first verifying dependency delivery from the core team.\"*\n- *\"Let's explore what trade-offs that option entails before we finalize the budget.\"*\n\n---\n\n### 3. Tone of Voice in Disagreement\n- Lower your pitch slightly; higher pitch sounds defensive or frantic.\n- Slow your speaking tempo by approximately 15%; deliberate speech conveys unflappable authority and intellectual rigor.\n\n---\n\n### 4. Case Study Analysis\nRead the case study of a software delivery deadline conflict in the workbook and record your 90-second diplomatic counter-proposal.",
        "material": {
          "title": "Module4-Diplomatic-Pushback-Handbook.pdf",
          "fileUrl": "/materials/spoken-english/module4-pushback-handbook.pdf",
          "fileSizeBytes": 1420000
        }
      }
    ]
  },
  {
    "title": "Spontaneous Thought & Mental Translation Elimination",
    "lessons": [
      {
        "title": "Cognitive Fluency - Breaking the Bengali-to-English Mental Translation Habit",
        "durationSec": 920,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: Cognitive Fluency: Breaking the Mental Translation Habit\n\nTrue fluency only begins when your internal monologue switches from your mother tongue to English. In this lesson, we study cognitive neuroscience tools to eradicate the mental translation loop.\n\n---\n\n### 1. The Dual-Processing Bottleneck\nWhen speaking via mental translation, your brain performs four sequential steps:\n1. Concept -> Bengali idea.\n2. Bengali sentence formulation (SOV syntax).\n3. Translation dictionary lookup for each word.\n4. Syntactic rearrangement into English (SVO syntax).\n\nThis quadruples cognitive latency, resulting in exhaustion, stuttering, and blank stares. Fluent speech bypasses steps 1-3, leaping directly from **Concept -> English Utterance**.\n\n---\n\n### 2. The Direct Association Technique\nCondition your brain to associate physical objects and emotional states directly with their English labels without Bengali mediation:\n- When you look at a window, do not think *\"জানালা\"* -> *\"window\"*. Perceive the physical glass and immediately think *\"window\"*.\n- When feeling stressed, immediately mentally narrate: *\"I'm feeling somewhat overwhelmed right now; let me take three deep breaths.\"*\n\n---\n\n### 3. The 10-Minute Internal English Monologue\nPractice silent internal English narration throughout your daily routine:\n- Making breakfast: *\"I need to boil the kettle, grab two slices of bread, and check my inbox.\"*\n- Walking to work: *\"The traffic along Mirpur road is exceptionally dense this morning; I should have taken the metro.\"*\n\n---\n\n### 4. Cognitive Habit Tracking\nDownload the **7-Day Cognitive Reset Tracking Sheet** and record at least three 5-minute English monologue sessions each day.",
        "material": {
          "title": "Module5-Cognitive-Fluency-Handbook.pdf",
          "fileUrl": "/materials/spoken-english/module5-cognitive-fluency.pdf",
          "fileSizeBytes": 1910000
        }
      },
      {
        "title": "The Shadowing Technique - Auditory Mimicry for Automatic Speech Rhythm",
        "durationSec": 980,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: The Advanced Shadowing Technique\n\nShadowing, pioneered by polyglot linguistics professor Alexander Arguelles, is the most scientifically validated protocol for acquiring native-like prosody, accent reduction, and speech rhythm.\n\n---\n\n### 1. What is Speech Shadowing?\nShadowing involves listening to recorded spoken English and repeating it aloud **almost simultaneously**, lagging behind the audio by approximately 200 to 300 milliseconds.\n- You are not listening, pausing, and repeating.\n- You are speaking along with the voice, mirroring pitch variations, breath pauses, and vowel reductions in real-time.\n\n---\n\n### 2. The 4-Stage Shadowing Protocol\n1. **Stage 1: Blind Listening:** Listen to the 60-second audio clip once with eyes closed. Grasp the cadence, speed, and overall message.\n2. **Stage 2: Silent Reading Sync:** Read the transcript while listening, observing where words link together and where unstressed syllables reduce to schwa.\n3. **Stage 3: Muffled Whisper:** Shadow the audio clip at a low whisper. Focus strictly on synchronization with the speaker's breathing cadence.\n4. **Stage 4: Full Voice Shadowing:** Shadow at standard speaking volume. Match the speaker's emotional conviction, vocal pitch, and stress peaks.\n\n---\n\n### 3. Target Shadowing Passage\nFollow along with trainer Tanvir Ahmad's audio clip:\n> *\"The secret of professional mastery is not the absence of difficulty, but the unwavering commitment to deliberate, focused practice. When you elevate your communication, you elevate every opportunity that lies ahead.\"*\n\n---\n\n### 4. Daily Shadowing Routine\nSpend 15 minutes daily with the audio tracks provided in the **Shadowing Audio Prompts Guide**.",
        "material": {
          "title": "Module5-Shadowing-Audio-Prompts-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module5-shadowing-guide.pdf",
          "fileSizeBytes": 2240000
        }
      },
      {
        "title": "Semantic Chunking - Direct Conceptual Mapping in English",
        "durationSec": 870,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: Semantic Chunking & Collocation Mastery\n\nFluent native speakers possess a mental library of over 100,000 prefabricated lexical chunks. Instead of building sentences word-by-word, they retrieve whole modular phrases.\n\n---\n\n### 1. What is a Semantic Chunk?\nA semantic chunk is a group of words that commonly co-occur and carry a unified conceptual meaning:\n- **Loose Words (Amateur):** *\"I... will... do... an... effort... to... come\"* (Unnatural, error-prone).\n- **Chunk (Fluent):** *\"I'll make every effort to be there.\"*\n- **Loose Words:** *\"He... has... big... chance... to... win\"*.\n- **Chunk:** *\"He stands a strong chance of winning.\"*\n\n---\n\n### 2. Four Essential Collocation Families\n1. **Verb + Noun:**\n   - *Reach a consensus*, *draw a conclusion*, *bridge the gap*, *shed light on*.\n2. **Adjective + Noun:**\n   - *A pressing priority*, *a steep learning curve*, *a viable alternative*, *compelling evidence*.\n3. **Adverb + Adjective:**\n   - *Readily accessible*, *profoundly grateful*, *blatantly obvious*, *highly recommended*.\n4. **Prepositional Frames:**\n   - *In terms of...*, *with regard to...*, *for the sake of...*, *in the light of...*\n\n---\n\n### 3. Chunk Substitution Drills\nPractice swapping the bolded chunks in conversation:\n- *\"**In terms of scalability**, our architecture is sound.\"*\n- *\"**With regard to customer retention**, the metrics are promising.\"*\n- *\"**From a regulatory standpoint**, we are fully compliant.\"*\n\n---\n\n### 4. Application Task\nDownload the **50 Essential Spoken Chunks Handbook** and incorporate at least 5 new collocations into your daily professional dialogue.",
        "material": {
          "title": "Module5-50-Spoken-Chunks-Handbook.pdf",
          "fileUrl": "/materials/spoken-english/module5-spoken-chunks.pdf",
          "fileSizeBytes": 1640000
        }
      },
      {
        "title": "Daily Monologue Drills - Spontaneous English Thought Cultivation",
        "durationSec": 900,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Daily Monologue Drills: The 3-Minute Stream of Consciousness\n\nThe most effective solitary fluency habit is the unedited stream-of-consciousness monologue. In this capstone lesson of Module 5, you establish your daily speaking ritual.\n\n---\n\n### 1. The 3-Minute Monologue Rules\n1. **Zero Pre-Planning:** Pick a topic at random from your prompt list and start your timer immediately.\n2. **Never Stop Speaking:** If your train of thought wanders, describe what you see or verbalize your processing (*\"Where was I? Ah yes, returning to the core idea...\"*).\n3. **No Correction:** Never rewind or repeat words. Train your brain forward momentum.\n4. **Voice Recording:** Always record using your phone's voice memo app.\n\n---\n\n### 2. Measuring Words-Per-Minute (WPM)\nCalculate your conversational tempo:\n- Count total words spoken across your 3-minute voice recording and divide by 3.\n- **Below 100 WPM:** Hesitant, frequent pauses, active mental translation.\n- **110 - 130 WPM:** Standard comfortable conversational rate.\n- **130 - 160 WPM:** Dynamic, native-level professional fluency.\n\n---\n\n### 3. Monologue Topics for this Week\n1. *\"The impact of remote working on social cohesion in Dhaka.\"*\n2. *\"A critical life lesson I learned from a major failure.\"*\n3. *\"Why learning English is an investment in human agency, not just career advancement.\"*\n\n---\n\n### 4. Module 5 Capstone\nSubmit your voice recording to your tutor for personalized feedback on WPM, chunk density, and hesitation frequency.",
        "material": {
          "title": "Module5-Monologue-Tracking-Sheet.pdf",
          "fileUrl": "/materials/spoken-english/module5-monologue-tracking.pdf",
          "fileSizeBytes": 1120000
        }
      }
    ]
  },
  {
    "title": "Mastering Complex Debates, Negotiations & Storytelling",
    "lessons": [
      {
        "title": "Discourse Markers & Structural Argumentation in High-Stakes Debates",
        "durationSec": 940,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 1: Structural Argumentation & Discourse Markers in Debates\n\nWhether defending a technical architectural decision before CTOs or debating policy, raw facts alone do not win arguments. Structure, rhetoric, and persuasive discourse markers do.\n\n---\n\n### 1. The PREP Model of Debate\nNever state a raw opinion without structural anchoring:\n- **P (Point):** Crisp thesis statement. (*\"Adopting microservices at this stage is prematurely complex.\"*)\n- **R (Reason):** The structural cause. (*\"Our engineering team consists of five engineers; the operational overhead will outstrip productivity gains.\"*)\n- **E (Evidence):** Concrete data or industry precedent. (*\"In our Q3 audit, monolithic deployments required twenty minutes, whereas maintaining four repositories tripled our CI/CD maintenance.\"*)\n- **P (Point):** Concluding forward impact. (*\"Therefore, we should consolidate our monolithic codebase until we hit fifty thousand active daily users.\"*)\n\n---\n\n### 2. High-Impact Debate Discourse Markers\n- **Establishing Premise:** *\"On the premise that quality precedes velocity...\"*, *\"To substantiate this position...\"*\n- **Polite Rebuttal:** *\"While I concur with the premise of cost reduction, that calculation overlooks ongoing cloud maintenance.\"*\n- **Counter-factual Framing:** *\"Had we implemented that policy last quarter, our customer support queue would have collapsed.\"*\n\n---\n\n### 3. Dissecting Logical Fallacies in English\nIdentify and articulate when someone makes a strawman argument or false dichotomy:\n- *\"With all due respect, that frames the issue as a false binary. We do not have to choose between security and user convenience—we can implement biometric authentication to achieve both.\"*\n\n---\n\n### 4. Debate Challenge\nDraft a PREP argument either in favor of or against automated code generation tools and share it in the discussion forum.",
        "material": {
          "title": "Module6-Debate-and-Argumentation-Guide.pdf",
          "fileUrl": "/materials/spoken-english/module6-debate-guide.pdf",
          "fileSizeBytes": 2050000
        }
      },
      {
        "title": "Principled Negotiation - Persuasion, Concessions & Win-Win Framing",
        "durationSec": 970,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 2: Principled Negotiation & Strategic Concessions\n\nNegotiation is not warfare—it is mutual problem solving. In this lesson, we study the Harvard Negotiation Project framework applied to spoken English salary and contract negotiations.\n\n---\n\n### 1. The Language of Principled Negotiation\nFocus on mutual interests rather than stubborn positional demands:\n- **Positional (Weak):** *\"I want a 30% raise or I'll look elsewhere.\"*\n- **Principled (Masterful):** *\"Based on my leadership of the enterprise migration that boosted retention by 22%, I'd like to align my compensation package with current senior industry benchmarks.\"*\n\n---\n\n### 2. The Conditional Concession Formula\nNever give away a concession for free in conversation. Always anchor it to an exchange:\n- *\"We can accommodate your accelerated delivery timeline, provided that the technical scope remains strictly frozen as of today.\"*\n- *\"I am open to adjusting the retainer fee, assuming we agree to a guaranteed 12-month contract commitment.\"*\n\n---\n\n### 3. Deflecting High-Pressure Demands\nWhen confronted with an aggressive ultimatum (*\"Take it or leave it\"*):\n- Maintain a warm, calm vocal register.\n- Use tactical silence for 3 full seconds.\n- Respond with an open exploratory inquiry: *\"Help me understand what constraints make that timeline non-negotiable from your side?\"*\n\n---\n\n### 4. Negotiation Simulation\nPractice the salary negotiation script provided in the attached **Negotiation Frameworks Guide**. Record your side of the dialogue.",
        "material": {
          "title": "Module6-Negotiation-Concession-Frameworks.pdf",
          "fileUrl": "/materials/spoken-english/module6-negotiation-frameworks.pdf",
          "fileSizeBytes": 1840000
        }
      },
      {
        "title": "Executive Storytelling - The 3-Act Narrative Arc for Leaders",
        "durationSec": 1020,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=ba-HMvLn_Ec",
        "content": "# Lesson 3: Executive Storytelling: The 3-Act Narrative Arc\n\nBullet points inform the intellect, but stories ignite the heart and drive organizational transformation. In this lesson, we master storytelling mechanics for executives and team leads.\n\n---\n\n### 1. The 3-Act Executive Story Arc\n1. **Act 1: The Status Quo & The Disruption:**\n   - Set the relatable scene: *\"Three years ago, our startup was operating out of a tiny two-room apartment in Dhanmondi. Everything was manual...\"*\n2. **Act 2: The Crucible & Turning Point:**\n   - The moment of acute vulnerability or crisis: *\"Then Black Friday hit. Our database collapsed, support tickets exploded into the thousands, and we were facing bankruptcy within forty-eight hours.\"*\n3. **Act 3: The Transformation & Universal Lesson:**\n   - The breakthrough and moral of the journey: *\"That crisis forced us to rewrite our entire distributed queue system. What seemed like a catastrophe became the very architecture that now powers half a million transactions a day.\"*\n\n---\n\n### 2. Sensory Language & Vivid Imagery\nReplace dry technical jargon with vivid sensory verbs:\n- Instead of *\"The project had problems\"*: *\"We were flying blind in a storm with no radar.\"*\n- Instead of *\"We made a lot of progress\"*: *\"We sprinted through the night, fueling ourselves on black coffee and sheer conviction.\"*\n\n---\n\n### 3. Pacing, Pausing & The Emotional Climax\n- Slow down your cadence when describing the darkest moment of the conflict.\n- Accelerate your tempo and lift your vocal pitch when describing the triumphant resolution.\n\n---\n\n### 4. Leadership Story Workshop\nCraft and record your personal 2-minute leadership transformation story using the worksheet provided below.",
        "material": {
          "title": "Module6-Executive-Storytelling-Playbook.pdf",
          "fileUrl": "/materials/spoken-english/module6-storytelling-playbook.pdf",
          "fileSizeBytes": 2310000
        }
      },
      {
        "title": "Impromptu Mastery - Mastering Table Topics & Graduation Showcase",
        "durationSec": 1100,
        "isFree": false,
        "videoProvider": "YOUTUBE_UNLISTED",
        "videoUrl": "https://www.youtube.com/watch?v=1n_jJ3q4u3Y",
        "content": "# Lesson 4: Impromptu Mastery: Table Topics & Graduation Showcase\n\nCongratulations on reaching the final lesson of the Complete Spoken English & Fluency Accelerator! In this graduation capstone, you prove your ability to speak spontaneously on any topic with poise and rhetorical mastery.\n\n---\n\n### 1. The Table Topics Impromptu Formulas\nWhen an unexpected question is thrust upon you with zero preparation time:\n- **Formula 1: The Timeline Arc (Past, Present, Future):**\n  - *\"In the early years of my career... Today, the landscape has radically shifted... Moving forward over the next decade...\"*\n- **Formula 2: The Expanding Circle (Self, Team, World):**\n  - *\"On a personal level... For our engineering organization... Looking at the broader global economy...\"*\n- **Formula 3: The Dialectic (Pros, Cons, Verdict):**\n  - *\"There are certainly clear merits... Conversely, we cannot ignore the risks... On balance, my recommendation is...\"*\n\n---\n\n### 2. Handling Curveball Questions with Poise\nWhen asked a bizarre or difficult question in an interview or panel discussion:\n- Smile genuinely.\n- Reframe the question to highlight your core strength:\n  - *\"That is an unorthodox scenario! What it really highlights is how one adapts under extreme uncertainty...\"*\n\n---\n\n### 3. Graduation Showcase Assignment\nDeliver your 3-minute unrehearsed graduation speech addressing the prompt:\n> *\"What does true fluency in English mean to you, and how will your enhanced voice shape your career and community?\"*\n\n---\n\n### 4. Course Certification Next Steps\nOnce you complete this lesson:\n1. Ensure all 24 curriculum lessons are marked complete.\n2. Verify that your comprehension quiz score is recorded.\n3. Access your **Verified FunBees Certificate of Spoken English Fluency** from your student dashboard!",
        "material": {
          "title": "Module6-Impromptu-Speaking-Mastery.pdf",
          "fileUrl": "/materials/spoken-english/module6-impromptu-mastery.pdf",
          "fileSizeBytes": 1750000
        }
      }
    ]
  }
];

const INSTRUCTORS = [
  {
    email: "tanvir.instructor@funbees.test",
    name: "Tanvir Ahmad",
    headline: "Cambridge Certified Spoken English Trainer",
    bio: "Twelve years coaching hesitant speakers into confident conversationalists.",
  },
  {
    email: "sharmin.instructor@funbees.test",
    name: "Sharmin Sultana",
    headline: "IELTS 8.5 - Academic & General Trainer",
    bio: "Former examiner-trained tutor specialising in Band 7.5+ Writing and Speaking.",
  },
  {
    email: "rafiqul.instructor@funbees.test",
    name: "Rafiqul Islam",
    headline: "Grammar & Professional Writing Specialist",
    bio: "Teaches grammar through writing that learners actually need at work.",
  },
];

const COURSES = [
  {
    slug: "spoken-english-fluency-accelerator",
    title: "Complete Spoken English & Fluency Accelerator",
    subtitle:
      "Overcome speaking hesitation, master daily conversational patterns, and build native-like accent confidence.",
    description:
      "A six-module programme that moves you from rehearsed sentences to spontaneous speech. Each module pairs listening models with guided speaking drills and weekly live practice.",
    category: "Spoken English",
    level: "ALL_LEVELS",
    price: "2500.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800&q=80",
    instructorEmail: "tanvir.instructor@funbees.test",
    modules: [
      "Foundations of Natural Pronunciation & Phonetics",
      "Overcoming Hesitation & Fluency Conditioning",
      "Daily Conversational Idioms & Colloquial Phrasal Verbs",
      "Professional Workplace Communication & Presentation Skills",
      "Spontaneous Thought & Mental Translation Elimination",
      "Mastering Complex Debates, Negotiations & Storytelling",
    ],
  },
  {
    slug: "ielts-academic-masterclass",
    title: "IELTS Academic Band 7.5+ Masterclass",
    subtitle:
      "Proven strategies for Listening, Reading, Task 2 Writing templates, and high-scoring Speaking cues.",
    description:
      "Eight modules covering every IELTS Academic section, with scoring rubrics explained, template banks for Task 1 and Task 2, and full-length timed practice.",
    category: "IELTS",
    level: "ADVANCED",
    price: "4500.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80",
    instructorEmail: "sharmin.instructor@funbees.test",
    modules: [
      "Understanding the IELTS Band Descriptors",
      "Listening: Prediction & Signposting",
      "Reading: Skimming, Scanning, Matching",
      "Writing Task 1: Data Description",
      "Writing Task 2: Argument Templates",
      "Speaking Part 1 & 2 Fluency",
      "Speaking Part 3 Abstract Discussion",
      "Full Mock Test & Review",
    ],
  },
  {
    slug: "grammar-writing-foundations",
    title: "English Grammar & Writing Foundations",
    subtitle:
      "From tense clarity and prepositions to formal email structuring and professional essay composition.",
    description:
      "Five modules that rebuild grammar from the ground up and apply it immediately to emails, reports, and essays used in Bangladeshi workplaces and universities.",
    category: "Grammar & Writing",
    level: "BEGINNER",
    price: "1800.00",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
    instructorEmail: "rafiqul.instructor@funbees.test",
    modules: [
      "Tense Clarity & Verb Forms",
      "Articles, Prepositions & Agreement",
      "Sentence Structure & Punctuation",
      "Formal Email & Letter Writing",
      "Professional Essay Composition",
    ],
  },
];

async function upsertUser({ email, name, role, headline, bio, passwordHash }) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, role, isActive: true, passwordHash },
    create: {
      email,
      name,
      role,
      passwordHash,
      isActive: true,
      emailVerified: new Date(),
    },
  });

  if (headline || bio) {
    await prisma.profile.upsert({
      where: { userId: user.id },
      update: { headline, bio },
      create: { userId: user.id, headline, bio },
    });
  }
  return user;
}

async function seedCurriculum(course, spec) {
  const existingModules = await prisma.module.findMany({
    where: { courseId: course.id },
    orderBy: { order: "asc" },
    include: { lessons: { orderBy: { order: "asc" } } },
  });

  if (existingModules.length > 0) {
    if (course.slug === "spoken-english-fluency-accelerator") {
      console.log("    enhancing all 6 modules for Spoken English Accelerator...");
      for (let m = 0; m < Math.min(existingModules.length, SPOKEN_COURSE_MODULES.length); m++) {
        const mod = existingModules[m];
        const moduleSpec = SPOKEN_COURSE_MODULES[m];

        if (mod.title !== moduleSpec.title) {
          await prisma.module.update({
            where: { id: mod.id },
            data: { title: moduleSpec.title },
          });
        }

        for (let l = 0; l < Math.min(mod.lessons.length, moduleSpec.lessons.length); l++) {
          const lessonSpec = moduleSpec.lessons[l];
          const lesson = mod.lessons[l];
          await prisma.lesson.update({
            where: { id: lesson.id },
            data: {
              title: lessonSpec.title,
              durationSec: lessonSpec.durationSec,
              isFree: lessonSpec.isFree,
              videoProvider: lessonSpec.videoProvider,
              videoRef: lessonSpec.videoUrl || lessonSpec.videoRef || null,
              content: lessonSpec.content,
            },
          });

          if (lessonSpec.material) {
            const existingMat = await prisma.learningMaterial.findFirst({
              where: { lessonId: lesson.id, title: lessonSpec.material.title },
            });
            if (!existingMat) {
              await prisma.learningMaterial.create({
                data: {
                  lessonId: lesson.id,
                  title: lessonSpec.material.title,
                  fileUrl: lessonSpec.material.fileUrl,
                  fileSizeBytes: lessonSpec.material.fileSizeBytes,
                },
              });
            }
          }
        }
      }
    }
    console.log(`    curriculum already present (${existingModules.length} modules) - updated & preserved`);
    return;
  }

  let lessonCount = 0;
  for (let m = 0; m < spec.modules.length; m++) {
    const moduleTitle = spec.modules[m];
    const createdModule = await prisma.module.create({
      data: { courseId: course.id, title: moduleTitle, order: m + 1 },
    });

    const isSpoken = course.slug === "spoken-english-fluency-accelerator";
    const spokenMod = isSpoken && SPOKEN_COURSE_MODULES[m] ? SPOKEN_COURSE_MODULES[m] : null;

    for (let l = 0; l < LESSON_PATTERN.length; l++) {
      const pattern = LESSON_PATTERN[l];
      const richSpec = spokenMod && spokenMod.lessons[l] ? spokenMod.lessons[l] : null;

      const createdLesson = await prisma.lesson.create({
        data: {
          moduleId: createdModule.id,
          title: richSpec ? richSpec.title : `${moduleTitle} - ${pattern.suffix}`,
          order: l + 1,
          isFree: richSpec ? richSpec.isFree : (m === 0 && l === 0),
          durationSec: richSpec ? richSpec.durationSec : pattern.duration,
          videoProvider: richSpec ? richSpec.videoProvider : "NONE",
          videoRef: richSpec ? (richSpec.videoUrl || richSpec.videoRef || null) : null,
          content: richSpec ? richSpec.content : `Lesson notes for "${moduleTitle} - ${pattern.suffix}". Staging seed content.`,
        },
      });

      if (richSpec && richSpec.material) {
        await prisma.learningMaterial.create({
          data: {
            lessonId: createdLesson.id,
            title: richSpec.material.title,
            fileUrl: richSpec.material.fileUrl,
            fileSizeBytes: richSpec.material.fileSizeBytes,
          },
        });
      }

      lessonCount++;
    }
  }
  console.log(`    created ${spec.modules.length} modules, ${lessonCount} lessons`);
}

async function main() {
  const seedPassword = process.env.SEED_PASSWORD || randomBytes(12).toString("base64url");
  const passwordHash = await hashPassword(seedPassword);

  console.log("Seeding staff accounts...");
  const admin = await upsertUser({
    email: "admin@funbees.test",
    name: "FunBees Admin",
    role: "ADMIN",
    headline: "Platform Administrator",
    passwordHash,
  });
  console.log(`  admin: ${admin.email}`);

  const instructorsByEmail = {};
  for (const spec of INSTRUCTORS) {
    const user = await upsertUser({ ...spec, role: "INSTRUCTOR", passwordHash });
    instructorsByEmail[spec.email] = user;
    console.log(`  instructor: ${user.email}`);
  }

  const student = await upsertUser({
    email: "student@funbees.test",
    name: "Demo Student",
    role: "STUDENT",
    headline: "Spoken English learner",
    passwordHash,
  });
  console.log(`  student: ${student.email}`);

  console.log("Seeding courses...");
  for (const spec of COURSES) {
    const instructor = instructorsByEmail[spec.instructorEmail];
    const course = await prisma.course.upsert({
      where: { slug: spec.slug },
      update: {
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        category: spec.category,
        level: spec.level,
        price: spec.price,
        thumbnailUrl: spec.thumbnailUrl,
        isPublished: true,
        status: "PUBLISHED",
        instructorId: instructor.id,
      },
      create: {
        slug: spec.slug,
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        category: spec.category,
        level: spec.level,
        price: spec.price,
        thumbnailUrl: spec.thumbnailUrl,
        isPublished: true,
        status: "PUBLISHED",
        instructorId: instructor.id,
      },
    });
    console.log(`  ${course.slug}`);
    await seedCurriculum(course, spec);
  }

  // One active enrollment so the learning player has something to open.
  const spokenCourse = await prisma.course.findUnique({
    where: { slug: "spoken-english-fluency-accelerator" },
  });
  if (spokenCourse) {
    const already = await prisma.enrollment.findFirst({
      where: { userId: student.id, courseId: spokenCourse.id },
    });
    if (!already) {
      await prisma.enrollment.create({
        data: { userId: student.id, courseId: spokenCourse.id, status: "ACTIVE" },
      });
      console.log("  enrolled Demo Student in spoken-english-fluency-accelerator");
    } else {
      console.log("  Demo Student already enrolled - left untouched");
    }
  }

  // Credentials go to a 0600 file rather than stdout, which ends up in logs.
  if (!process.env.SEED_PASSWORD) {
    const target = path.join(__dirname, "..", ".seed-credentials");
    const emails = [
      "admin@funbees.test",
      ...INSTRUCTORS.map((i) => i.email),
      "student@funbees.test",
    ];
    writeFileSync(
      target,
      `# FunBees staging seed accounts - shared password\n` +
        emails.map((e) => `${e}`).join("\n") +
        `\n\nPASSWORD=${seedPassword}\n`,
      { mode: 0o600 }
    );
    console.log(`\nCredentials written to ${target} (mode 600)`);
  }

  const counts = {
    users: await prisma.user.count(),
    courses: await prisma.course.count(),
    modules: await prisma.module.count(),
    lessons: await prisma.lesson.count(),
    enrollments: await prisma.enrollment.count(),
  };
  console.log("\nRow counts:", JSON.stringify(counts));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
