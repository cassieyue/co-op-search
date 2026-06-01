# User Stories

**Project**: Co-op Search
**Status**: In progress
**Last updated**: 2026-05-23

> **Delivery approach:** Phase 1 delivers all P0 features as a Claude MCP plugin (agents + skills) — Claude acts as the interface. Phase 2 wraps the same functionality in a web UI. User stories describe desired behavior regardless of interface layer.

---

## P0 — Must Have for Launch

---

### US-01 — Student Profile Setup

**As a** Northeastern co-op student, **I want to** enter my major, skills, experiences, projects, coursework, and other profile details during onboarding, **so that** the app can match me to relevant jobs and generate accurate application materials.

**Acceptance Criteria:**
- **Given** I open the app for the first time, **when** I complete onboarding, **then** I have entered: major, co-op cycle, GPA (optional), skills, experiences, projects, coursework, interests, LinkedIn URL (optional), professional website URL (optional)
- **Given** I want to add a project, **when** I enter the project name, description, tech stack, and bullets, **then** it is stored and available for matching and resume generation
- **Given** I want to add a course, **when** I enter a course name and description, **then** it is stored and available for matching and resume generation
- **Given** I have a profile, **when** I update any field, **then** job matches reflect the change on next `/jobs` or `/scan`
- **Given** I upload my current resume, **when** the app parses it, **then** skills, experiences, projects, courses, LinkedIn URL, and website URL are pre-populated for review and confirmation

---

### US-02 — NUworks Job Digest (Every 2–3 Days)

**As a** student, **I want** the app to pull all new business-relevant co-op listings from NUworks every 2–3 days, **so that** I can see every new opportunity ranked by relevance without manually browsing the platform.

**Acceptance Criteria:**
- **Given** I have logged into NUworks (first-run manual login via Playwright browser window, including 2FA), **when** the scrape runs, **then** it fetches all new business-relevant listings posted since the last scrape
- **Given** listings have been fetched, **when** I view the job list, **then** all new jobs are shown ranked by match score (high to low), each displaying title, company, deadline, and match score
- **Given** I have already seen a job in a previous scrape, **when** new listings load, **then** previously seen jobs are visually distinguished from new ones
- **Given** NUworks is unavailable or the session has expired, **when** scraping fails, **then** the app shows the last cached listings with a timestamp and prompts re-authentication if needed

---

### US-03 — Personalized Job Matching

**As a** student, **I want to** see all new co-op listings ranked by how well they match my full profile — including my major, skills, experiences, and coursework — **so that** the most relevant jobs surface to the top automatically.

**Acceptance Criteria:**
- **Given** my profile is complete, **when** listings are displayed, **then** they are sorted by match score (high to low) by default
- **Given** a job listing, **when** I view its match score, **then** I can see which profile factors contributed (e.g. "matches: Financial Accounting course, Excel skill, Marketing interest")
- **Given** I want to filter further, **when** I apply filters (e.g. by company, deadline, role type), **then** results update without re-scraping

---

### US-04 — AI Resume Tailoring

**As a** student, **I want** the app to generate a fully tailored resume for a specific job, **so that** each application highlights the right content without me rewriting anything manually.

**Acceptance Criteria:**
- **Given** I select a job listing, **when** I request a tailored resume, **then** the app generates a complete, tailored resume optimized for that job description using my profile within 30 seconds
- **Given** the AI-generated resume, **when** I review it, **then** I can edit any section inline before downloading or submitting
- **Given** I finalize the resume, **when** I proceed to apply, **then** the edited version is used for submission

---

### US-05 — AI Cover Letter Generation

**As a** student, **I want** the app to generate a cover letter tailored to a specific job, **so that** each cover letter feels personal and targeted without writing it from scratch.

**Acceptance Criteria:**
- **Given** I select a job listing, **when** I request a cover letter, **then** the app generates a personalized cover letter drawing on my profile and the job description within 30 seconds
- **Given** the generated cover letter, **when** I review it, **then** I can edit any section before finalizing
- **Given** I finalize the cover letter, **when** I proceed to apply, **then** the edited version is used for submission

---

---

## P1 — Should Have

### US-06 — Direct Application Submission

**As a** student, **I want to** submit my application directly to NUworks from within the app, **so that** I don't have to switch platforms or re-upload documents.

**Acceptance Criteria:**
- **Given** I have a tailored resume and cover letter ready, **when** I click "Submit Application", **then** the app fills and submits the NUworks application form on my behalf
- **Given** submission is successful, **when** I return to the job listing, **then** it is marked "Applied" with a timestamp
- **Given** submission fails, **when** an error occurs, **then** the app notifies me and provides a fallback link to submit manually on NUworks

### US-07 — Application Tracker
**As a** student, **I want to** view all jobs I've applied to with status and date, **so that** I can keep track of my applications in one place.

### US-08 — Saved Jobs
**As a** student, **I want to** bookmark job listings to revisit later, **so that** I can shortlist opportunities without applying immediately.

### US-09 — Deadline Alerts
**As a** student, **I want to** be notified when a saved or matched job's deadline is approaching, **so that** I don't miss application windows.

---

### US-10 — Interview Question Generation

**As a** student, **I want** the app to generate a list of likely interview questions for a specific job based on the job description and my profile, **so that** I can prepare targeted answers without researching from scratch.

**Acceptance Criteria:**
- **Given** I open the interview prep suite for a job, **when** questions are generated, **then** ≥5 role-specific questions are returned within 15 seconds
- **Given** the question list, **when** I review it, **then** each question is drawn from the job description and/or my profile (no generic filler)

---

### US-11 — Answer Coaching

**As a** student, **I want** AI feedback on my drafted answers to interview questions, **so that** I can improve my responses using the STAR format before the real interview.

**Acceptance Criteria:**
- **Given** I type a draft answer to a question, **when** I request feedback, **then** the app evaluates the answer against STAR format and returns specific suggestions within 15 seconds
- **Given** feedback is returned, **when** I revise my answer, **then** I can request another round of feedback on the updated draft

---

### US-12 — Company Research Brief

**As a** student, **I want** the app to generate a concise company and role summary for a job I'm preparing for, **so that** I can quickly learn the key facts without spending time on manual research.

**Acceptance Criteria:**
- **Given** I open the interview prep suite for a job, **when** I request a research brief, **then** a summary covering company background, recent news, role expectations, and likely interview focus areas is returned within 20 seconds
- **Given** the brief, **when** I review it, **then** the content is sourced from public information and clearly attributed

---

### US-13 — Mock Interview Mode

**As a** student, **I want to** practice a full mock interview with AI acting as the interviewer, **so that** I can simulate the real experience and get feedback on how I come across.

**Acceptance Criteria:**
- **Given** I start a mock interview session for a job, **when** the session begins, **then** the AI introduces itself and asks the first interview question based on the job description
- **Given** I respond to each question, **when** I submit my answer, **then** the AI asks a natural follow-up or moves to the next question
- **Given** I end the session, **when** the session closes, **then** a feedback summary is shown covering answer quality, STAR structure, and areas to improve

---

## P2 — Nice to Have

### US-14 — Resume Version History
**As a** student, **I want to** access past tailored resumes organized by job, **so that** I can reuse or reference previous versions.

### US-15 — Match Explanation Detail
**As a** student, **I want to** see a full breakdown of why a job scored high or low, **so that** I can better understand and refine my profile.

### US-16 — Export Application Package
**As a** student, **I want to** download my resume and cover letter as a ZIP file, **so that** I can submit manually if needed.
