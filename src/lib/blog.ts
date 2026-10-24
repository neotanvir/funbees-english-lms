export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string[]; // paragraphs
  category: string;
  author: string;
  publishedAt: string; // ISO date
  readMinutes: number;
  coverImageUrl: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-stop-translating-in-your-head",
    title: "How to Stop Translating in Your Head When Speaking English",
    excerpt: "Break free from mental translation and start thinking directly in English with proven chunking techniques and situational drills.",
    category: "Spoken English",
    author: "Tanvir Ahmad",
    publishedAt: "2026-10-18T09:00:00Z",
    readMinutes: 5,
    coverImageUrl: "https://images.unsplash.com/photo-1543269865-cbf427effbad?w=800&q=80",
    body: [
      "When learning English as a second language, one of the most frustrating bottlenecks is the habit of mental translation. You formulate an idea in your native tongue, search for vocabulary, construct grammatical structures, and finally speak. By the time the words leave your mouth, the natural conversational moment has often passed.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      "To overcome this barrier, transition to 'thought chunking.' Instead of translating individual words, memorize functional collocations and conversational bridges such as 'as far as I know,' 'to be completely honest,' and 'what I mean by that is.' These pre-assembled linguistic blocks give your brain instant traction without cognitive lag.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Aliquam id diam maecenas ultricies mi eget mauris pharetra et.",
      "Dedicate five minutes each morning to narrating your immediate environment out loud in simple English sentences. Describe what you are pouring into your mug, the weather outside, or your top priority for the morning. Over time, your neural pathways will wire direct associations between physical reality and English expression."
    ],
  },
  {
    slug: "ielts-speaking-band-8-secrets",
    title: "Top 5 IELTS Speaking Part 2 Strategies to Reach Band 8.0",
    excerpt: "Master the 1-minute preparation window, structure coherent 2-minute long-turns, and exhibit authentic idiomatic resource effortlessly.",
    category: "IELTS Preparation",
    author: "Sharmin Sultana",
    publishedAt: "2026-10-14T11:30:00Z",
    readMinutes: 6,
    coverImageUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80",
    body: [
      "In the IELTS Speaking test, Part 2 is often the most nerve-wracking stage for test-takers. You are given a prompt card and precisely 60 seconds to prepare a monologue lasting between one and two minutes. Candidates scoring Band 6.5 often treat each bullet point as an isolated checklist, leading to abrupt halts and unnatural pauses.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam. Sed nisi. Nulla quis sem at nibh elementum imperdiet. Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta. Mauris massa.",
      "To hit Band 8.0 or higher, structure your response as an engaging chronological narrative: the background setting, the focal complication, the emotional reaction, and the retrospective lesson learned. This dynamic narrative arc naturally unlocks sophisticated discourse markers like 'in retrospect,' 'unexpectedly,' and 'what struck me most was.'",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor.",
      "During your one-minute preparation, write keywords rather than full sentences. Map out two vivid sensory adjectives and a reflective closing thought. When speaking, maintain steady rhythm, modulate your pitch naturally, and let the narrative unfold smoothly."
    ],
  },
  {
    slug: "common-pronunciation-mistakes-bangladeshi-learners",
    title: "Overcoming Common Pronunciation Traps for Bengali Speakers",
    excerpt: "Learn how to tackle intrusive vowels, distinguish between /v/ and /b/, and place syllable stress accurately for international clarity.",
    category: "Pronunciation & Accent",
    author: "Tanvir Ahmad",
    publishedAt: "2026-10-10T14:15:00Z",
    readMinutes: 4,
    coverImageUrl: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=800&q=80",
    body: [
      "Every language possesses its own unique phonetic inventory and rhythmic cadence. For native Bengali speakers learning English, certain consonant clusters and vowel sounds present consistent articulatory hurdles that can hinder international intelligibility.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras dapibus vivamus elementum semper nisi. Aenean vulputate eleifend tellus. Aenean leo ligula, porttitor eu, consequat vitae, eleifend ac, enim. Aliquam lorem ante, dapibus in, viverra quis, feugiat a, tellus.",
      "A prevalent pattern is the insertion of an epenthetic vowel before initial /s/ clusters—turning 'station' into 'istation' or 'school' into 'eschool.' This happens because syllable structure in Bengali rarely allows initial s-consonant clusters without vowel support. Practicing continuous airflow by hissing the /s/ before releasing the stop consonant will eliminate this habit within days.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus viverra nulla ut metus varius laoreet. Quisque rutrum. Aenean imperdiet. Etiam ultricies nisi vel augue. Curabitur ullamcorper ultricies nisi. Nam eget dui. Etiam rhoncus.",
      "Another crucial distinction is between the labiodental fricative /v/ and the bilabial plosive /b/. Placing your upper teeth gently against your lower lip while allowing vocal chord vibration produces the crisp /v/ required for words like 'value,' 'voice,' and 'event.'"
    ],
  },
  {
    slug: "mastering-workplace-email-etiquette",
    title: "Mastering Professional Email Etiquette for Global Remote Work",
    excerpt: "Craft clear, diplomatic, and concise workplace emails that build executive trust with international cross-functional teams.",
    category: "Business English",
    author: "Rafiqul Islam",
    publishedAt: "2026-10-06T08:00:00Z",
    readMinutes: 5,
    coverImageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80",
    body: [
      "In modern remote and hybrid corporate cultures, written communication serves as your digital presence. How you frame questions, establish timelines, and deliver feedback over email or Slack directly influences how colleagues and international clients perceive your professionalism.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas tempus, tellus eget condimentum rhoncus, sem quam semper libero, sit amet adipiscing sem neque sed ipsum. Nam quam nunc, blandit vel, luctus pulvinar, hendrerit id, lorem. Maecenas nec odio et ante tincidunt tempus.",
      "Always front-load your primary ask using the BLUF framework: Bottom Line Up Front. Rather than writing three paragraphs of contextual backstory before asking for approval, state the objective in your opening sentence: 'I am writing to request your approval on the revised curriculum timeline outlined below.'",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec vitae sapien ut libero venenatis faucibus. Nullam quis ante. Etiam sit amet orci eget eros faucibus tincidunt. Duis leo. Sed fringilla mauris sit amet nibh. Donec sodales sagittis magna.",
      "Replace blunt imperatives with polite modal auxiliaries. Instead of 'Send me the report today,' use 'Could you please share the draft report by 4 PM today so we can review before the sync?' This subtle modulation maintains momentum while demonstrating interpersonal diplomacy."
    ],
  },
  {
    slug: "daily-habits-for-english-fluency",
    title: "7 Micro-Habits That Build English Fluency in 20 Minutes a Day",
    excerpt: "You do not need four-hour study marathons. Discover the compound power of bite-sized daily speaking, listening, and shadowing routines.",
    category: "Fluency Habits",
    author: "Tanvir Ahmad",
    publishedAt: "2026-09-29T16:45:00Z",
    readMinutes: 5,
    coverImageUrl: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80",
    body: [
      "Consistency reliably beats intensity when acquiring a new spoken language. Spending 20 targeted minutes every single day reshapes speech motor habits far more effectively than an exhausting four-hour cram session once every two weeks.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed consequat, leo eget bibendum sodales, augue velit cursus nunc, quis gravida magna mi a libero. Fusce vulputate eleifend sapien. Vestibulum purus quam, scelerisque ut, mollis sed, nonummy id, metus.",
      "Incorporate the 'Speech Shadowing' technique into your routine. Listen to a short 60-second podcast segment or news broadcast, pause, and immediately repeat the audio, mimicking the speaker's exact rhythm, pitch rise-and-fall, and syllable elongation. This trains the physical mouth muscles to replicate authentic cadence.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam accumsan lorem in dui. Cras ultricies mi eu turpis hendrerit fringilla. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia Curae; In ac dui quis mi consectetuer lacinia.",
      "Pair this with a reflective five-minute voice memo recording on your smartphone. Summarize an interesting article or discuss your day. Re-listening after a week will provide concrete proof of your progressive fluency gains."
    ],
  },
  {
    slug: "understanding-english-tenses-without-memorization",
    title: "Understanding English Tenses Naturally Without Memorizing Tables",
    excerpt: "Shift your focus from rigid formula charts to communicative timeline anchors that make verb forms intuitive and effortless.",
    category: "Grammar & Writing",
    author: "Rafiqul Islam",
    publishedAt: "2026-09-22T10:20:00Z",
    readMinutes: 6,
    coverImageUrl: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
    body: [
      "Traditional grammar instruction frequently presents English tenses as a bewildering grid of 12 abstract mathematical formulas. Learners spend months memorizing auxiliary rules yet hesitate when called upon to express a spontaneous narrative.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nam pretium turpis et arcu. Duis arcu tortor, suscipit eget, imperdiet nec, imperdiet iaculis, ipsum. Sed aliquam ultrices mauris. Integer ante arcu, accumsan a, consectetuer eget, posuere ut, mauris.",
      "Tenses in English are best understood through the lens of 'aspect'—specifically how the speaker views the action in time. The Simple aspect states a standalone fact or routine; the Continuous aspect frames an action in progress with a spotlight on duration; and the Perfect aspect connects a completed prior action directly to the current reference moment.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent adipiscing. Phasellus ullamcorper ipsum rutrum nunc. Nunc nonummy metus. Vestibulum volutpat pretium libero. Cras id dui. Aenean ut eros et nisl sagittis vestibulum. Nullam nulla eros, ultricies sit amet.",
      "When you think of the Present Perfect ('I have completed the task') as a bridge that brings past relevance into right now, you immediately understand why native speakers use it for breaking announcements and immediate updates."
    ],
  },
  {
    slug: "job-interview-confidence-in-english",
    title: "How to Answer Tough Job Interview Questions in English with Poise",
    excerpt: "Use the STAR story framework to showcase leadership, technical capability, and concise English communication under pressure.",
    category: "Career English",
    author: "Sharmin Sultana",
    publishedAt: "2026-09-15T12:00:00Z",
    readMinutes: 7,
    coverImageUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&q=80",
    body: [
      "Interviewing for multinational corporations, foreign remote agencies, or graduate admissions is an exercise in structured storytelling. Even highly skilled professionals can stumble if they lack a clear narrative framework to express their accomplishments in English.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputate eleifend tellus. Aenean leo ligula, porttitor eu, consequat vitae, eleifend ac, enim.",
      "Adopt the STAR method: Situation, Task, Action, and Result. Dedicate 20% of your answer to painting the background, 60% explaining the precise actions you personally spearheaded, and 20% sharing quantifiable results. This guarantees that your speech remains focused, persuasive, and easy for the panel to follow.",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquam lorem ante, dapibus in, viverra quis, feugiat a, tellus. Phasellus viverra nulla ut metus varius laoreet. Quisque rutrum. Aenean imperdiet. Etiam ultricies nisi vel augue.",
      "Practice bridging statements when facing unexpected questions: 'That is a multifaceted challenge. In my previous role, I approached a similar situation by...' This grants you three valuable seconds to compose your thoughts while exuding executive calm."
    ],
  },
];

export function getAllPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
