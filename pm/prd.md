# Product Requirements Document

**Project**: Co-op Search
**Status**: In progress
**Last updated**: 2026-05-23

---

## 1. Problem Statement

Northeastern co-op students using NUworks spend significant time every co-op cycle manually scrolling through all job listings with no personalized relevance ranking. The platform's filters are category-based only (e.g. "business") and cannot filter by skills, interests, or experience. Once a student identifies a relevant job, they must manually tailor their resume and write a cover letter from scratch for each application, then upload and submit through NUworks. There is no tool that connects discovery, matching, document generation, submission, and interview prep in one workflow.

**Impact:** Hours lost per cycle to low-fit listings; risk of missing high-fit jobs; repetitive manual document work per application; no structured support once an interview is secured.

---

## 2. User Personas

Two primary personas with meaningfully different needs:

**Persona A — First-cycle student (sparse profile)**
- Sophomore or junior, first co-op, limited work history (1–2 part-time roles or class projects)
- Resume is thin; AI matching must surface relevant jobs even with a low-signal profile
- Needs more guidance: cover letter scaffolding, interview coaching from fundamentals
- Higher anxiety around the process; onboarding clarity matters more

**Persona B — Experienced co-op student**
- Has completed 1–2 prior co-ops; richer experience and skills profile
- Needs speed: fast tailoring across many applications, efficient filtering
- Mock interview mode and answer coaching are the highest-value differentiators
- Comfortable with the process; wants automation, not hand-holding

Where product behavior differs: AI match scoring must not penalize sparse profiles (Persona A); resume generation for Persona A requires more generative lift since there is less to select from.

---

## 3. Goals & Success Metrics

| Goal | Baseline | Target | How to Measure |
|------|----------|--------|----------------|
| Reduce time spent browsing listings | ~60 min/week (assumed; to be validated post-launch) | <15 min/week | Self-reported time in app, measured at 30 days post-launch |
| Surface relevant jobs | 0% personalized ranking today | Top 10 results are ≥80% relevant | User thumbs up/down rating per job match |
| Reduce resume tailoring time | ~45 min per application (assumed) | <10 min per application | Time from job view to resume download, measured at 30 days post-launch |
| Complete application flow in-app | 0% today | 100% of applications submitted without leaving the app | Submission success rate |
| Interview prep engagement | 0% today | ≥50% of applied-to jobs have prep suite accessed | % of applications where prep suite was opened |
| Interview prep satisfaction | Baseline N/A | ≥70% of users who complete a mock interview report feeling more prepared | Post-session single-question survey (thumbs up/down) |

### Non-Goals (v1)
- Supporting job platforms other than NUworks
- Multi-user / team features
- Mobile app (web only)
- Automated application submission without user review
- Offer tracking or negotiation support
- Employer-side features

---

## 4. Scope

### IN scope for v1:
- NUworks scraping via a local MCP server (Playwright-based) — all new business-relevant jobs, re-scraped every 2–3 days
- Student profile onboarding (major, skills, experiences, projects, coursework, interests, GPA, co-op cycle, LinkedIn URL, professional website URL)
- Resume upload + parsing to pre-populate profile including courses
- AI-powered job match scoring across major, skills, experiences, and coursework
- AI resume tailoring — AI generates a fully tailored resume for the selected job; user edits the output before downloading or submitting
- AI cover letter generation drawing on student profile and job description; user reviews and edits before use
- Direct application submission to NUworks
- Application tracker (fields: job title, company, date applied, status, notes)
- Saved jobs + deadline alerts
- Interview prep suite (per-job, accessible after viewing or applying to a job):
  - AI-generated interview questions based on the job description and student profile
  - Answer coaching with AI feedback (STAR format guidance)
  - Company/role research brief auto-generated from public sources
  - Mock interview mode: conversational AI practice session acting as interviewer; ends with a feedback summary

#### Auth & session handling
Playwright opens a visible browser window on first run; the user logs in manually including 2FA — no credentials are stored. Session cookies are saved to an encrypted local file and reused on subsequent scrapes. When a session expires or a scrape fails due to auth, the app surfaces a notification prompting the user to re-authenticate via a "Re-login" button that re-opens the Playwright browser window. Cookies are scoped to the local machine and cleared on sign-out.

### OUT of scope for v1 (deliberate deferral):
- Other job platforms (LinkedIn, Handshake) — focus on NUworks first
- Mobile app — web only
- Automated submission without user review — always human-in-the-loop
- Multi-user or shared profiles
- Offer tracking or negotiation support
- Export application package — manual workaround exists

### Future consideration:
- Expand to other job platforms
- Browser extension for NUworks overlay
- Integration with calendar for interview scheduling

---

## 5. Prioritization (MoSCoW)

| Feature | Priority | Rationale |
|---------|----------|-----------|
| Student profile + resume upload (incl. experiences, projects, coursework) | Must | Matching and tailoring depend on it |
| NUworks scraping via MCP (all new business jobs, every 2–3 days) | Must | Core data source |
| Personalized job matching across major, skills, experience, courses | Must | Core value prop |
| AI resume tailoring (AI-generated, user edits output) | Must | Core value prop |
| AI cover letter generation | Must | In scope for v1 |
| Direct NUworks submission | Should | High value but highest risk item; deprioritized to unblock faster core delivery |
| Application tracker | Should | High value, low complexity |
| Saved jobs + deadline alerts | Should | Reduces missed opportunities |
| Interview prep: AI-generated questions + answer coaching | Should | High value post-application; depends on job match data |
| Interview prep: company research brief | Should | Low complexity, high utility |
| Interview prep: mock interview mode | Could | Highest effort; committed for v1 but first to scope down if timeline is at risk |
| Resume version history | Could | Useful but not blocking |
| Match explanation detail | Could | Nice UX enhancement |
| Export application package | Won't (v1) | Manual workaround exists |

---

## 6. Acceptance Criteria

Minimum testable criteria per Must/Should feature. Error states and edge cases expanded in the QA Test Plan.

| Feature | Given | When | Then |
|---------|-------|------|------|
| Resume upload + parsing | User uploads a PDF resume | System parses the file | Profile fields (skills, experiences, projects, education, courses, LinkedIn, website) pre-populated within 10 seconds; user can edit any field |
| Resume upload + parsing | User uploads a non-PDF file | System attempts to parse | Error shown: "Please upload a PDF resume"; no profile fields modified |
| Job matching | Profile has ≥3 skills and ≥1 experience entry | User views job list | Jobs ranked by match score; each job shows score and top 3 matching reasons |
| Job matching | Profile is sparse (0 experiences, <3 skills) | User views job list | Jobs still ranked; UI prompts user to add more profile detail to improve matches |
| AI resume tailoring | User selects a job and requests a tailored resume | AI generates the resume | Tailored resume returned within 30 seconds; user can edit inline before downloading |
| AI cover letter | User selects a job and requests a cover letter | AI generates the letter | Cover letter returned within 30 seconds; user can edit before use |
| NUworks submission | User reviews and confirms application | System submits via Playwright | Confirmation screen shown with NUworks application ID; entry added to application tracker |
| NUworks submission | NUworks session is expired at submission time | System attempts submission | User prompted to re-authenticate; submission retried automatically after re-auth |
| Session expiry (scrape) | Session expires between scrapes | Scheduled scrape runs | App surfaces "Re-login required" notification; user clicks "Re-login" to re-authenticate via Playwright browser window |
| Interview prep: questions | User opens prep suite for a job | System generates questions | ≥5 role-specific questions returned within 15 seconds, drawn from job description and student profile |
| Mock interview | User starts a mock interview session | AI acts as interviewer | Conversational session works; user can end at any time; feedback summary shown on completion |

---

## 7. Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| NUworks DOM structure changes, breaking scraping | High (near-certain over one semester) | High — scraping and submission stop working | Log scrape runs with structured output; alert on parse failures; maintain DOM selectors in a config file so they can be updated without a code deploy |
| NUworks rejects automated form submission | Medium | High — submission feature fails entirely | Test end-to-end in development before committing; design fallback that opens NUworks in browser with fields pre-filled |
| Claude API latency exceeds user tolerance for generation tasks | Medium | Medium — frustrating UX | Set 30-second timeout with progress indicator; allow async generation so user can navigate away and return |
| Session cookie file compromised on a shared machine | Low | High — NUworks session exposed | Encrypt cookies at rest using machine-specific key; document shared-machine risk during onboarding |
| AI-generated resume contains hallucinated content | Medium | High — student submits inaccurate application | Always require user review before download or submission; UI must make clear the user is responsible for accuracy |

---

## 8. Open Questions

All questions resolved.

| # | Question | Owner | Status |
|---|----------|-------|--------|
| 1 | Can NUworks form structure be reliably automated for submission? | Engineering | **Decided:** Yes — Playwright MCP has full DOM access; form automation is reliable |
| 2 | What AI model for resume/cover letter/interview prep generation? | Engineering | **Decided:** Claude (Anthropic) — claude-sonnet-4-6 for all generation tasks |
| 3 | How frequently should NUworks be re-scraped? | PM | **Decided:** Every 2–3 days |
| 4 | Should NUworks credentials be stored locally or per session? | Engineering/Security | **Decided:** No credential storage — user logs in manually via Playwright browser window (handles 2FA); session cookies stored locally (encrypted) and reused until expiry |
| 5 | Will Northeastern's career center grant Symplicity API access? | PM | **Decided:** No — proceed with Playwright scraping |
| 6 | Are the Symplicity API endpoints still active? | Engineering | **Closed:** Symplicity API not pursued; Playwright scraping is the approach |
