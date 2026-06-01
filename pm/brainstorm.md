# Product Brainstorm — Feature Set Validation

**Project**: Co-op Search
**Status**: Done
**Last updated**: 2026-04-27

---

## Step 1 — Frame the Challenge

**How might we** give a Northeastern co-op student the fastest path from "I need a co-op" to "I have interviews" — without spending hours on NUworks?

**Primary user:** A Northeastern business student doing their own co-op search, who knows what they want but loses time to manual browsing, repetitive resume work, and context-switching between tools.

**Hard constraints:**
- NUworks is the required platform — no API, scraping required (highest technical risk)
- Solo builder — feature scope must be realistic for one person
- Must work this co-op cycle — not a long-term project

**Soft constraints:**
- Eventually shareable with other NU students — architecture shouldn't be so personal it can't generalize
- Human-in-the-loop on all submissions — never auto-apply without review

**Success condition:** A winning feature set lets you submit more high-quality applications in less time, with enough interview conversions to validate the approach within one co-op cycle.

---

## Step 2 — Ideas (14 total)

1. **Conventional — Full-stack job search assistant** *(like Teal HQ)*
Build everything: profile, matching, resume tailoring, cover letter, tracker. The "complete solution" approach. Risk: too much to build before the cycle ends.

2. **Adjacent — Spotify Discover Weekly model**
Generate a weekly ranked shortlist of the top 10 matched NUworks jobs. Low friction, high signal — you only open the app once a week.

3. **Adjacent — Notion AI "improve this" pattern**
Show the job description side-by-side with your existing resume and highlight exactly which bullets to change and why. Surgical inline editing, not a full rewrite.

4. **Contrarian — Skip the scraper entirely for v1**
Paste job descriptions manually. Lose automation, gain reliability. Validates AI tailoring value before solving the hard technical problem.

5. **Contrarian — Apply to fewer jobs, better**
Use AI to identify your top 3 jobs per week and go deep on tailoring those applications. Quality over quantity — matches the "multiple interviews" success metric better than volume.

6. **Minimal — Match score only MVP**
Scrape NUworks and show a ranked list with match scores. No resume tailoring, no submission. Fastest to build, immediately useful, de-risks the scraping problem first.

7. **Minimal — Chrome extension overlay** *(like nucoop.app)*
Inject match scores directly into the NUworks UI rather than building a separate app. Students stay in the platform they know.

8. **Maximal — AI co-op coach** *(like Harvey for lawyers)*
Analyzes your full profile, tells you which skills to develop, predicts which companies are likely to interview you, and coaches your cover letter for tone and persuasion.

9. **Technology-led — MCP agent that runs the whole workflow**
A Claude agent briefed once that autonomously scrapes, scores, generates documents, surfaces the top 3 for your review, and queues them for submission. You just approve.

10. **Technology-led — Resume as a living document**
Maintain one master resume with 15–20 bullets. AI selects and reorders the best 6–8 bullets per job. One source of truth, infinite variations.

11. **User-led — Remove the copy-paste step**
Students already copy job descriptions into ChatGPT to rewrite their resume. The core feature is removing that copy-paste step between NUworks and ChatGPT — not building a new AI model.

12. **User-led — Shared application intelligence**
Aggregate anonymized signal from multiple NU students — "3 students applied to this role, 1 got an interview." Like Glassdoor for NUworks applications.

13. **Adjacent — Smart job alerts**
Set up saved searches with your profile as the filter. Get notified when a new high-match job appears. Turns passive browsing into active notification.

14. **Contrarian — Cover letter first**
Most tools lead with resume tailoring. Cover letters are what students dread most. Leading with a great cover letter generator may be the highest-value, fastest-to-validate feature.

---

## Step 3 — Clusters

- **Cluster A — Scrape & Surface** (ideas 2, 6, 7, 13): Get NUworks data in front of you faster with less noise
- **Cluster B — Document Intelligence** (ideas 3, 10, 11, 14): Make resume and cover letter tailoring dramatically faster
- **Cluster C — End-to-End Automation** (ideas 1, 9): Full pipeline from search to submission
- **Cluster D — Quality over Volume** (ideas 4, 5): Fewer, better applications
- **Cluster E — Network & Intelligence** (ideas 8, 12): Social signals, career coaching, shared data

```mermaid
flowchart LR
    A["🔍 Cluster A\nScrape & Surface\n(ideas 2, 6, 7, 13)"]
    B["📄 Cluster B\nDocument Intelligence\n(ideas 3, 10, 11, 14)"]
    C["🤖 Cluster C\nEnd-to-End Automation\n(ideas 1, 9)"]
    D["🎯 Cluster D\nQuality over Volume\n(ideas 4, 5)"]
    E["🧠 Cluster E\nNetwork & Intelligence\n(ideas 8, 12)"]

    A -->|"feeds into"| C
    B -->|"feeds into"| C
    D -->|"shapes scope of"| C
    A -->|"complements"| B
    D -->|"reframes"| A
    E -->|"amplifies"| B
    E -.->|"future layer on"| C
```

- **Most conventional:** Cluster A
- **Most novel:** Cluster E
- **Broadest range:** Cluster B

---

## Step 4 — Evaluation

| Idea | User Impact | Feasibility | Novelty | Speed to Validate | Notes |
|------|-------------|-------------|---------|-------------------|-------|
| **6. Match score only MVP** | M | H | L | H | De-risks scraping fast; proves core value without full build |
| **4. Skip scraper for v1** | M | H | L | H | Removes biggest technical risk; validates AI tailoring value immediately |
| **10. Modular resume bullets** | H | H | M | M | High reuse value; no scraping dependency; works for any job |
| **5. Top 3 jobs/week, go deep** | H | M | M | M | Directly matches "multiple interviews" goal; forces quality over quantity |
| **9. MCP agent — full pipeline** | H | M | H | L | Right direction but high build complexity for solo dev |
| **14. Cover letter first** | H | H | M | H | Most dreaded task; fastest differentiator; no scraping needed |

```mermaid
flowchart TD
    Start(["What matters most right now?"])
    Start --> Q1{"Is NUworks scraping\nworking reliably?"}
    Q1 -->|No| Skip["🟡 Quick Win\nSkip scraper v1\nManual paste + AI tailoring"]
    Q1 -->|Yes| Q2{"Do you want interviews\nthis cycle?"}
    Q2 -->|Yes, fast| Top3["🟢 Best Bet\nTop 3 jobs/week + modular\nresume bullets + cover letter"]
    Q2 -->|Yes, and want to go deep| Full["🔵 Bold Move\nFull MCP agent pipeline\nscrape → score → tailor → submit"]
    Q2 -->|Unsure about feature set| MVP["🟡 Quick Win\nMatch score MVP only\nvalidate scraping + ranking first"]
    Top3 --> Validate{"Getting interviews?"}
    Validate -->|Yes| Full
    Validate -->|No| Skip
```

---

## Step 5 — Recommendations

### 🟢 Best Bet — Top 3 jobs/week + modular resume bullets + cover letter first

Build a focused weekly workflow: scrape NUworks, surface your top 3 matched jobs, generate modular resume bullet selections and a cover letter for each, queue for your review and submission.

- **Next action:** Define the "top 3" ranking algorithm — what weights matter most (match score, deadline proximity, company size preference)?
- **Key assumption:** Quality beats volume — 3 well-tailored applications outperform 20 generic ones for interview conversion
- **Most likely failure:** Scraping breaks mid-cycle. **De-risk:** Build the manual paste fallback in parallel so the tailoring layer works even without the scraper

### 🔵 Bold Move — Full MCP agent pipeline

The complete vision: scrape → score → tailor resume → generate cover letter → human review → submit. One workflow, no context switching.

- **Next action:** Spike the NUworks scraper first (test the NUWorks Co-op Grader endpoints) before building anything else
- **Key assumption:** NUworks/Symplicity scraping is stable enough to rely on through a full co-op cycle
- **Most likely failure:** Scraping breaks or sessions expire. **De-risk:** Automate re-authentication via Playwright login simulation

### 🟡 Quick Win — Skip the scraper, manual paste + AI tailoring

Paste a job description from NUworks. AI generates tailored resume and cover letter. You review and submit.

- **Next action:** Build the tailoring UI first — paste job description, upload resume, get tailored output in under 5 minutes
- **Key assumption:** AI tailoring quality alone is worth the tool, even without automated discovery
- **Most likely failure:** Manual copy-paste feels like too much friction. **De-risk:** Add a browser bookmarklet to capture the job description with one click

### Ideas worth revisiting

| Idea | When it becomes viable |
|------|----------------------|
| Shared application intelligence (12) | If other NU students start using the tool — even 5 users creates useful signal |
| Chrome extension overlay (7) | If the standalone app feels like too much context-switching |
| AI co-op coach (8) | After one full cycle — you'll have real data on what worked |
| Job alert notifications (13) | Once scraping is stable — add as a background job |

---

## Step 6 — What's Missing

- **Application conversion data:** No baseline for how many interviews the manual approach produces per cycle
- **Scraping feasibility is unvalidated:** Test the NUWorks Co-op Grader endpoints before committing to the feature set
- **Timeline:** How many weeks until the co-op application cycle closes? Determines Quick Win vs. Bold Move
- **Resume breadth:** Modular bullet selection requires a master resume with enough breadth to draw from
