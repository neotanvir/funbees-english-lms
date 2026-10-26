# Video Hosting Strategy & Provider Comparison

**Target:** FunBees English LMS  
**Audience:** Platform Owner & Engineering Leads  
**Purpose:** Evaluate video infrastructure options to transition from placeholder mockups to production-grade video delivery, comparing costs, developer complexity, and piracy protection.

---

## 1. Provider Comparison Matrix

| Provider | Storage Cost | Streaming / Egress Cost | Transcoding Cost | Access Control / Security | Developer Effort | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Bunny Stream** | $0.01 / GB / month | $0.005–$0.01 / GB (Asia: ~$0.01) | Free automated transcoding | DRM (Widevine/FairPlay) + Token Authentication + Direct Embed Player + Domain Locking | **Low** (Clean iframe or standard HLS via Video.js) | **Recommended for Launch (Best Value)** |
| **Cloudflare Stream** | $5.00 / 1,000 mins stored / mo (~$0.005/min) | $1.00 / 1,000 mins streamed (~$0.001/min) | Included in storage fee | Signed URL Tokens + Allowed Origins + Webhook Verification | **Low-Medium** (Stream Player SDK or HLS) | **Strong Alternative (Predictable pricing by minute)** |
| **Vimeo Pro / Standard** | ~$20–$65 / month flat (tier limits) | Included up to bandwidth caps | Included | Domain-level privacy restriction (no token signing on base tiers) | **Low** (Vimeo Embed Player) | **Not Recommended** (Strict monthly upload/bandwidth caps; higher cost for early stage) |
| **Unlisted YouTube** | Free | Free | Free | **None** (Anyone with link/iframe URL can share, rip, or re-post) | **Lowest** (Simple standard iframe embed) | **Permissible for Free Previews Only** |
| **Self-Hosted HLS on cPanel/VPS** | Included in VPS disk | Included in hosting bandwidth | High CPU usage (FFmpeg queue on server) | Signed cookies / Nginx secure_link | **High** (Custom FFmpeg transcoding pipeline, high server load) | **Refused** (Will exhaust cPanel CPU/RAM limits) |

---

## 2. Cost Analysis at Scale

### Assumptions
- **Curriculum:** 1 Flagship Course (24 lessons, avg 15 mins/lesson = 360 mins / 6 hours total video).
- **Video Storage:** 6 hours encoded at 1080p/720p adaptive bitrate ≈ 7.2 GB master storage.
- **Consumption:**
  - 100 students: Each student watches 10 hours of video over course lifecycle ≈ 60,000 mins streamed ≈ 720 GB egress.
  - 1,000 students: 10,000 hours streamed ≈ 600,000 mins streamed ≈ 7,200 GB egress.

### Cost Breakdown
| Scenario | Bunny Stream | Cloudflare Stream | Vimeo Pro / Standard | Unlisted YouTube |
| :--- | :--- | :--- | :--- | :--- |
| **100 Active Students** | **~$7.27 / month**<br>• Storage (7.2 GB): $0.07<br>• Egress (720 GB): $7.20 | **~$61.80 / month**<br>• Storage (360 mins): $1.80<br>• Streaming (60k mins): $60.00 | **~$20.00 / month**<br>(Fixed plan tier) | **$0.00** |
| **1,000 Active Students** | **~$72.07 / month**<br>• Storage (7.2 GB): $0.07<br>• Egress (7.2 TB): $72.00 | **~$601.80 / month**<br>• Storage (360 mins): $1.80<br>• Streaming (600k mins): $600.00 | **~$65.00+ / month**<br>(Exceeds standard limits; requires enterprise tier) | **$0.00** |

---

## 3. Piracy Protection & Content Security Analysis

1. **The Unlisted YouTube Problem:**
   - Unlisted YouTube videos provide **zero access control**.
   - Any student can inspect the DOM or right-click the video, copy the YouTube video ID, and share it publicly on social media, messaging groups, or download it via third-party downloaders.
   - **Verdict:** Suitable only for free marketing previews or promotional introductory lessons. Unacceptable for paid flagship curriculum.

2. **Domain Restrictions (Vimeo):**
   - Restricts embedding to `funbeesenglish.com` or `radiant-charcoal-camel.bytemartbd.com`.
   - Prevents other websites from embedding the iframe, but students can still inspect network traffic to intercept media stream URLs.

3. **Tokenized Signed URLs & Dynamic Watermarking (Bunny Stream / Cloudflare):**
   - The LMS backend generates a time-limited HMAC SHA-256 token per student session.
   - Streams expire within 2 hours. If a link is copied and shared, it immediately fails for unauthorized users.
   - Bunny Stream provides an integrated visual watermark (displaying the student's email/ID across the player), drastically reducing screen-recording leaks.

---

## 4. Implementation Recommendation

1. **Short-Term (Development & Zero-Cost Testing):**
   - Implement real embedded playback for `YOUTUBE_UNLISTED` and direct MP4/HLS streams using `youtube-nocookie.com` to eliminate advertising, tracking, and third-party cookies.
   - Verify lesson 1 playback immediately without requiring third-party subscription overhead.

2. **Production Launch Recommendation (Paid Transition):**
   - Adopt **Bunny Stream**:
     - Lowest cost at both 100 ($7.27/mo) and 1,000 ($72.07/mo) student tiers.
     - Built-in video transcoding (1080p, 720p, 480p, 360p adaptive HLS).
     - Signed token authentication natively supported by Next.js API route.
     - Global CDN edge caching in Singapore and regional Asian PoPs ensures buffer-free playback for Bangladeshi broadband and 4G connections.
