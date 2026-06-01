# Feature Brief

**Project**: Co-op Search
**Status**: In progress
**Last updated**: 2026-05-23

---

## Problem Hypothesis

We believe **Northeastern co-op students** experience **friction finding relevant jobs** when **searching Northeastern's NUworks platform**, because listings aren't filtered by personal interest or skill match. This causes students to **waste time manually reviewing dozens of irrelevant postings** and **miss good-fit opportunities**. We know this because the search tools are generic and not personalized. We think an **AI-powered job matching + resume tailoring tool** connected to the NUworks co-op listing could help.

---

## Existing Signals

| Signal | Evidence | Strength |
|--------|----------|----------|
| Manual job discovery is the core pain | User scrolls through all business listings with no relevance ranking | Strong |
| No personalization in NUworks filters | Filters are category-based (e.g. "business"), not interest/skill-based | Strong |
| Resume tailoring is manual and repetitive | Resume re-tailored per job, from scratch each time | Strong |
| Application workflow is multi-step and fragmented | Login → filter → scroll → review → prep docs → upload → submit | Strong |
| Cover letter adds additional friction | Separate document to prepare per application | Medium |

**Signal summary:** High signal, all from direct user experience. Workflow is entirely manual end-to-end.

---

## Current Workflow (As-Is)

1. Login to NUworks
2. Filter to show jobs for business
3. Scroll through listings to find new jobs
4. Review application requirements per job
5. Prepare documents — tailor resume and write cover letter
6. Upload and submit application

---

## Competitive Research

| Tool | How it solves this | Gaps |
|------|--------------------|------|
| **Handshake** | University job platform with interest-based matching, employer messaging | Not integrated with NUworks; NU co-op uses NUworks specifically |
| **LinkedIn Jobs** | Skills-based job recommendations, Easy Apply | Not co-op specific; no NUworks integration |
| **Teal** | Job tracker + AI resume tailoring per job description | No job discovery; requires manual copy-paste of job descriptions |
| **Simplify** | Browser extension that auto-fills applications, saves job listings | No matching or resume tailoring; focused on application speed |
| **Rezi / Jobscan** | Resume optimization against job descriptions (ATS scoring) | No job discovery or application submission; resume-only |

**Gap:** No tool connects job discovery (from NUworks) + matching (by interest/skills) + resume tailoring + application in one workflow.

---

## Problem Statement

**Who:** Northeastern co-op students searching for work placements via NUworks

**What:** There is no way to surface relevant job listings based on personal interests and studies — students must manually scroll all listings and self-assess fit for each one

**When:** Every co-op cycle, during the active job search period (typically weeks of daily or weekly browsing)

**Why it matters:** Students waste significant time on low-fit listings and risk missing high-fit opportunities buried in the list. Resume tailoring adds more manual effort per application with no tooling support.

**How big:** Every Northeastern co-op student faces this every cycle — universal, recurring pain point

---

## Open Questions — Resolved

1. **Does NUworks have a public API or will we need to scrape listings?** — No public API; will need to scrape NUworks listings.
2. **How does the student define "match"?** — Combination of major, skills, past experience, and interests.
3. **Should resume tailoring be suggestion-based or AI-generated?** — AI-generated; user reviews before finalizing.
4. **Is cover letter generation in scope for v1?** — Yes.
5. **Does the app submit directly to NUworks or guide to the page?** — Direct submission to NUworks is the goal.

---

## Discovery Summary

**Problem:** Northeastern co-op students waste time manually browsing NUworks because there's no personalized job matching, and must tailor resumes from scratch for every application.

**Users Affected:** All Northeastern co-op students — primary user is a business student

**Key Evidence:**
- Full manual workflow: login → scroll → self-assess fit → prep docs → submit
- NUworks filters are category-based only, no skill/interest matching
- No existing tool connects NU-specific job discovery + matching + resume tailoring in one place

**What We Know Now (resolved during define phase):**
- NUworks has no public API; Playwright MCP scraping is the approach, re-scraped every 2–3 days
- Match is based on major, skills, experiences, and coursework; AI generates match score + top 3 reasons
- Resume tailoring is AI-generated (full resume), user edits the output — no manual modular selection step
- Cover letter generation and interview prep (questions, coaching, research brief, mock interview) are all in v1
- Direct NUworks submission via Playwright is in scope; session cookies handle 2FA after first manual login
- AI model: Claude (claude-sonnet-4-6) for all generation tasks

**Delivery Approach:**
- **Phase 1:** Build as a Claude MCP plugin (agents + skills) — Claude acts as the interface to validate core functionality end-to-end without UI investment
- **Phase 2:** Wrap proven functionality in a web UI for broader student use

**Recommended Next Step:** Run `/tech-plan` to design the MCP plugin architecture for Phase 1
