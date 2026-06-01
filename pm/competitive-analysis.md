# Competitive Analysis

**Project**: Co-op Search
**Status**: In progress
**Last updated**: 2026-04-25

---

## Summary

No existing tool combines NUworks/Symplicity scraping + AI resume tailoring + direct application submission in a single pipeline. Every competitor does one piece. Co-op Search is building the full stack on an underserved platform.

---

## Competitor Profiles

### NUWorks Co-op Grader (open-source)
**Repo:** github.com/Ashwin-Iyer1/NUWorks-Co-op-grader

- Authenticates against NUworks (Symplicity backend) using session cookies extracted from browser DevTools
- Makes authenticated API calls to pull co-op listings
- Scores each listing 0–100 using GPT-4 against a user-provided profile

**Gaps:** No resume tailoring, no application submission. Hard-coded to four industries. Sessions expire and must be manually regenerated. Dormant student project.

**Key insight:** Proves session-cookie authentication against Symplicity's backend API works — de-risks our scraping approach.

---

### nucoop.app (Chrome Extension)

- Chrome extension injected into the NUworks portal UI
- Accepts a resume PDF upload; extracts skills locally
- Applies color-coded match badges to job listings in-browser
- Tracks application status including rejections

**Gaps:** No resume tailoring, no application submission. Matching is NLP-based (not LLM). Chrome-only. No cover letter generation.

**Key insight:** Most polished NUworks-specific product currently available. Sets the UX bar for in-portal job scoring.

---

### JobSpy + JobSpy MCP Server (open-source)

- Scrapes LinkedIn, Indeed, Glassdoor, Google Jobs, ZipRecruiter concurrently
- MCP wrappers expose scraping as Claude-callable tools

**Gaps:** Zero support for university-specific portals (NUworks, Handshake, Symplicity). No resume tailoring, matching, or application submission.

**Key insight:** Validates MCP-based job scraping as a viable architecture pattern.

---

### Shortlist MCP

- MCP server for job search + application on mainstream ATS platforms (Ashby, Lever, SmartRecruiters, Workable)
- Form prefilling from stored profile data with user approval gate before submission

**Gaps:** No university portal support. No resume tailoring per job. No job scraping.

**Key insight:** Validates the user-gated submission pattern — never submit without explicit approval.

---

### job-apply-plugin (open-source)

- Playwright MCP + Chrome MCP for authenticated sessions and form interaction
- Supports LinkedIn Easy Apply, Greenhouse, Ashby, Lever, Rippling, Workday

**Gaps:** No university portal support. Cannot authenticate to NUworks. No resume tailoring or job discovery.

**Key insight:** Most direct architectural parallel to what we're building — Playwright MCP + AI + form submission is the right approach.

---

### Simplify Copilot

- Chrome/Firefox extension with autofill across thousands of ATS platforms
- Kanban job tracker; premium tier adds AI resume/cover letter generation

**Gaps:** No university portal support. No per-job resume tailoring in free tier. Not built for co-op eligibility logic.

**Key insight:** Largest installed base in this space. If it ever adds university portal support, it becomes a serious threat.

---

### Teal HQ

- Resume builder with ATS keyword match scoring
- Chrome extension saves jobs; AI keyword suggestions for resume improvement

**Gaps:** No automated submission. Resume tailoring is AI-assisted but manual. No university portal support.

**Key insight:** Good reference for resume match score UX and keyword breakdown UI patterns.

---

### LoopCV / JobCopilot

- Mass auto-apply platforms submitting 50–100+ applications/day across mainstream boards
- AI-generated CV variants and basic cover letters per application

**Gaps:** No university portal support confirmed. Application quality is superficial — mass-apply approach can damage employer relationships.

**Key insight:** What NOT to build — ungated mass submission is a trust and quality risk.

---

### CareerOS

- Chrome extension for saving jobs and contacts; university partnership model
- CRM-style job search management for students

**Gaps:** Only available at partner universities. No automated submission, no resume tailoring, no NUworks integration.

---

## Comparison Matrix

| Capability | Co-op Search (target) | NUworks Grader | nucoop.app | JobSpy MCP | Shortlist MCP | job-apply-plugin | Simplify | Teal |
|---|---|---|---|---|---|---|---|---|
| NUworks / Symplicity scraping | Target | Partial | Partial (in-browser) | No | No | No | No | No |
| MCP architecture | Yes (Playwright) | No | No | Yes | Yes | Yes | No | No |
| AI resume tailoring per job | Target | No | No | No | No | No | Partial (paid) | Partial (manual) |
| Job-profile matching / scoring | Target | Yes (GPT-4) | Yes (NLP) | No | No | No | Yes (ATS score) | Yes (match %) |
| Automated application submission | Target | No | No | No | Yes (gated) | Yes (gated) | No | No |
| Cover letter generation | Target | No | No | No | No | No | No | No |
| University portal support | Target | Yes (NUworks) | Yes (NUworks) | No | No | No | No | No |
| Free / open source | TBD | Free/OSS | Free | Free/OSS | Free | Free/OSS | Free + paid | Free + paid |

---

## Strategic Insights

### Competitive Whitespace
No tool combines all three: (1) authenticated NUworks/Symplicity scraping, (2) per-job AI resume tailoring, and (3) direct application submission. This is an uncontested position.

### Where Co-op Search Can Win
1. **End-to-end automation on an underserved portal** — own the full funnel (scrape → score → tailor → submit) on NUworks
2. **Playwright MCP is the right architecture** — validated by job-apply-plugin and Shortlist MCP
3. **Session-authenticated scraping is proven** — NUWorks Co-op Grader confirms it works
4. **Co-op-specific intelligence is a moat** — eligibility rules, cycle timing, academic constraints; no general tool can replicate this

### Threats to Watch
- **nucoop.app** — most direct competitor; if it adds resume tailoring + submission it becomes a real rival
- **Simplify Copilot** — dominant in general space; if it adds university portal support it could commoditize quickly
- **Shortlist MCP** — actively adding platforms; university portals could be next

---

## Recommended Actions Before Building

1. **Try the NUWorks Co-op Grader** against a live NUworks session to confirm Symplicity API endpoints still work
2. **Inquire with Northeastern's career center** about Symplicity API access — if granted, cleaner than scraping
3. **Install nucoop.app** and test matching quality — sets the bar our AI matching needs to clear

---

## Feature Matrix

| Feature | **Co-op Search** | NUWorks Co-op Grader | nucoop.app | JobSpy MCP | Shortlist MCP | job-apply-plugin | Simplify Copilot | Teal HQ | LoopCV / JobCopilot |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **DATA & DISCOVERY** | | | | | | | | | |
| NUworks / Symplicity scraping | ✅ Target | ⚠️ Partial (manual cookie) | ⚠️ In-browser only | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Authenticated session handling | ✅ Target | ⚠️ Manual | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Cached listings (offline fallback) | ✅ Target | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| General job board scraping | ❌ (v1) | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **PROFILE & MATCHING** | | | | | | | | | |
| Student profile onboarding | ✅ Target | ⚠️ Manual input | ❌ | ❌ | ⚠️ Basic | ⚠️ Basic | ⚠️ Basic | ✅ | ⚠️ Basic |
| Resume upload + auto-parse | ✅ Target | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| AI-powered job match scoring (LLM) | ✅ Target | ✅ GPT-4 | ❌ NLP only | ❌ | ❌ | ❌ | ⚠️ ATS keywords | ⚠️ ATS keywords | ❌ |
| Match by major + skills + experience + interests | ✅ Target | ⚠️ 4 industries only | ⚠️ Skills only | ❌ | ❌ | ❌ | ❌ | ⚠️ Skills only | ❌ |
| Match explanation / factor breakdown | ✅ Target (P2) | ⚠️ Score only | ⚠️ Badge only | ❌ | ❌ | ❌ | ⚠️ Keyword list | ⚠️ Keyword list | ❌ |
| Co-op eligibility logic (graduation year, cycle) | ✅ Target | ❌ | ⚠️ Partial | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **DOCUMENT GENERATION** | | | | | | | | | |
| AI resume tailoring per job (LLM) | ✅ Target | ❌ | ❌ | ❌ | ❌ | ❌ | ⚠️ Paid only | ⚠️ Manual + AI assist | ⚠️ Basic |
| Human review before finalizing resume | ✅ Target | N/A | N/A | N/A | N/A | N/A | ✅ | ✅ | ❌ |
| AI cover letter generation per job | ✅ Target | ❌ | ❌ | ❌ | ❌ | ❌ | ⚠️ Paid only | ❌ | ⚠️ Basic |
| Human review before finalizing cover letter | ✅ Target | N/A | N/A | N/A | N/A | N/A | ✅ | N/A | ❌ |
| Resume version history per job | ✅ Target (P2) | ❌ | ❌ | ❌ | ⚠️ 5 stored | ❌ | ❌ | ✅ | ❌ |
| **APPLICATION & TRACKING** | | | | | | | | | |
| Direct submission to NUworks | ✅ Target | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| User approval gate before submission | ✅ Target | N/A | N/A | N/A | ✅ | ✅ | N/A | N/A | ❌ |
| Manual fallback if submission fails | ✅ Target | N/A | N/A | N/A | ❌ | ❌ | N/A | N/A | N/A |
| Application tracker (applied jobs + dates) | ✅ Target | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ⚠️ Basic |
| Saved / bookmarked jobs | ✅ Target (P1) | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Deadline alerts | ✅ Target (P1) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Export application package (ZIP) | ❌ (v2) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ⚠️ PDF only | ❌ |
| **ARCHITECTURE** | | | | | | | | | |
| MCP server architecture | ✅ Target | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Local / privacy-first processing | ✅ Target | ⚠️ Partial | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| Browser extension companion | ❌ (future) | ❌ | ✅ | ❌ | ❌ | ⚠️ Chrome MCP | ✅ | ✅ | ❌ |
| **FEATURE COUNT (of 24 features)** | **24 / 24** | **4 / 24** | **7 / 24** | **2 / 24** | **4 / 24** | **4 / 24** | **9 / 24** | **9 / 24** | **3 / 24** |

**Legend:** ✅ Full support &nbsp;|&nbsp; ⚠️ Partial / limited &nbsp;|&nbsp; ❌ Not supported &nbsp;|&nbsp; N/A Not applicable

**Takeaway:** No competitor covers more than 9 of the 24 features. Co-op Search is the only tool targeting all of them — particularly the combination of NUworks-specific scraping, LLM-quality matching, and gated direct submission that no one else has.

---

## Sources
- github.com/Ashwin-Iyer1/NUWorks-Co-op-grader
- nucoop.app
- github.com/speedyapply/JobSpy
- github.com/mathhire/shortlistjobs-mcp
- github.com/neonwatty/job-apply-plugin
- simplify.jobs/copilot
- tealhq.com
- symplicity.com/developer/csm
