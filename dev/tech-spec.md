# Technical Specification — Phase 1: Claude MCP Plugin

**Project**: Co-op Search
**Status**: Draft
**Created**: 2026-05-23
**Last Updated**: 2026-05-23
**PRD**: `pm/prd.md`

---

## 1. Overview

Phase 1 builds the co-op search tool as a **Claude MCP plugin** — a local MCP server that exposes tools for browser automation and data I/O, while Claude itself acts as the intelligence layer (matching, generation, interview prep) and the user interface (conversation, slash commands).

There is no web UI in Phase 1. All interaction happens through Claude CLI. Phase 2 will wrap this same backend in a web interface.

**Key architectural principle:** The MCP server is the I/O layer only. It handles Playwright automation, file reads/writes, PDF parsing, and session management. Claude handles all reasoning, ranking, and generation using the data the MCP server provides.

---

## 2. Goals & Non-Goals

### Goals
- Implement a working end-to-end workflow: scrape → match → tailor → prep → (submit)
- Keep the MCP server stateless where possible — all state lives in local JSON files
- Make DOM selectors externally configurable so NUworks UI changes don't require code deploys
- Never store NUworks credentials — session cookies only, encrypted at rest

### Non-Goals
- Web UI (Phase 2)
- Multi-user support
- Cloud storage or sync
- NUworks submission (Phase 1b)

---

## 3. Architecture Overview

```
User
  ↓ natural language or /skill
Claude (claude-sonnet-4-6)
  ↓ MCP tool calls
MCP Server (Node.js / TypeScript)
  ├── session.ts      — cookie encrypt/decrypt, Playwright login
  ├── scraper.ts      — Playwright NUworks DOM extraction
  ├── profile.ts      — profile read/write
  ├── jobs.ts         — jobs cache read/write
  ├── documents.ts    — resume/cover letter file save
  ├── tracker.ts      — application tracker read/write
  ├── pdf.ts          — PDF resume text extraction
  └── submitter.ts    — NUworks form submission (Phase 1b)
  ↓ reads/writes
Local Data (gitignored)
  ├── data/profile.json
  ├── data/jobs-cache.json
  ├── data/applications.json
  └── data/documents/       ← generated resumes and cover letters
~/.nuworks-session           ← encrypted cookies (outside project dir)
```

Claude's role:
- Calls MCP tools to get data (jobs, profile)
- Performs all scoring, ranking, and text generation in its context window
- Drives the user through the workflow conversationally
- Calls MCP tools to persist outputs (save document, save application)

---

## 4. Project Structure

```
co-op-search/
├── mcp-server/
│   ├── src/
│   │   ├── index.ts           ← MCP server entry point, tool registration
│   │   ├── tools/
│   │   │   ├── session.ts     ← login, check session, load/save cookies
│   │   │   ├── scraper.ts     ← Playwright NUworks scraper
│   │   │   ├── profile.ts     ← get_profile, save_profile
│   │   │   ├── jobs.ts        ← get_jobs, save_jobs_cache
│   │   │   ├── documents.ts   ← save_document (resume/cover letter)
│   │   │   ├── tracker.ts     ← get_applications, save_application
│   │   │   ├── pdf.ts         ← parse_resume_pdf
│   │   │   └── submitter.ts   ← submit_to_nuworks (Phase 1b)
│   │   ├── lib/
│   │   │   ├── crypto.ts      ← AES-256-GCM cookie encryption
│   │   │   └── storage.ts     ← typed JSON read/write helpers
│   │   └── types/
│   │       └── index.ts       ← Profile, Job, Application types
│   ├── selectors.json         ← NUworks DOM selectors (external config)
│   ├── package.json
│   └── tsconfig.json
├── .claude/
│   └── skills/
│       ├── scan.md            ← /scan: scrape + rank jobs
│       ├── jobs.md            ← /jobs: show cached ranked list
│       ├── apply.md           ← /apply: resume + cover letter workflow
│       ├── prep.md            ← /prep: interview prep suite
│       └── profile.md        ← /profile: view/edit student profile
├── data/                      ← runtime data (gitignored)
│   ├── profile.json
│   ├── jobs-cache.json
│   ├── applications.json
│   └── documents/
├── .gitignore
└── CLAUDE.md
```

---

## 5. Data Models

```typescript
// profile.json
interface Profile {
  name: string;
  email: string;
  major: string;
  graduationYear: number;
  coopCycle: 'fall' | 'spring'; // which cycle they're applying for
  gpa?: number;                 // optional; used in resume header and matching
  skills: string[];
  experiences: Experience[];
  projects: Project[];
  coursework: Course[];
  interests: string[];
  linkedinUrl?: string;
  websiteUrl?: string;
  resumePath?: string;  // path to original uploaded PDF
  updatedAt: string;    // ISO 8601
}

interface Experience {
  id: string;           // uuid
  title: string;
  company: string;
  startDate: string;    // YYYY-MM
  endDate?: string;     // YYYY-MM; omit if current
  bullets: string[];
}

interface Project {
  id: string;           // uuid
  name: string;
  description: string;
  techStack: string[];  // languages, frameworks, tools used
  bullets: string[];    // accomplishments / what was built
  url?: string;         // link to project if public
}

interface Course {
  id: string;           // uuid
  name: string;
  description: string;
}

// jobs-cache.json
interface JobsCache {
  lastScrapedAt: string;
  jobs: Job[];
}

interface Job {
  id: string;           // NUworks internal job ID
  title: string;
  company: string;
  description: string;
  requirements: string[];
  deadline?: string;    // ISO 8601 date
  postedDate: string;
  nuworksUrl: string;
  scrapedAt: string;
}

// applications.json
interface Application {
  id: string;           // uuid
  jobId: string;
  jobTitle: string;
  company: string;
  status: 'saved' | 'applied' | 'interviewing' | 'rejected' | 'offered';
  appliedAt?: string;
  resumePath?: string;
  coverLetterPath?: string;
  notes: string;
  nuworksApplicationId?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## 6. MCP Tools

All tools are registered in `index.ts` with Zod input schemas and return plain JSON objects.

### `check_session`
Reads the encrypted session file and checks whether NUworks cookies are still valid.
- **Input:** none
- **Output:** `{ valid: boolean; expiresAt?: string }`

### `login_nuworks`
Opens a Playwright browser window for the user to log in manually (including 2FA). Saves resulting cookies encrypted to `~/.nuworks-session`. Waits up to 3 minutes for login completion (detected by redirect to NUworks dashboard URL).
- **Input:** none
- **Output:** `{ success: boolean; error?: string }`
- **Side effects:** writes `~/.nuworks-session`

### `scrape_nuworks_jobs`
Launches Playwright with saved session cookies, navigates to NUworks co-op listings, extracts all business-relevant jobs posted since last scrape. Uses `selectors.json` for all DOM queries. On selector mismatch, returns a structured error identifying the failing selector — does not throw.
- **Input:** `{ since?: string }` (ISO 8601; defaults to `lastScrapedAt` from cache)
- **Output:** `{ jobs: Job[]; newCount: number; lastScrapedAt: string; error?: string }`
- **Side effects:** writes `data/jobs-cache.json`; appends to `data/scrape-log.json`

### `get_jobs`
Returns cached job listings from disk.
- **Input:** `{ since?: string }`
- **Output:** `{ jobs: Job[]; lastScrapedAt: string | null }`

### `get_profile`
Reads `data/profile.json`. Returns an empty profile skeleton if the file does not exist.
- **Input:** none
- **Output:** `Profile`

### `save_profile`
Merges a partial update into `data/profile.json`.
- **Input:** `Partial<Profile>`
- **Output:** `{ success: boolean; profile: Profile }`

### `parse_resume_pdf`
Extracts raw text from a PDF at the given path. Returns raw text plus a structured `Partial<Profile>` suggestion for Claude to review with the user before saving.
- **Input:** `{ filePath: string }`
- **Output:** `{ rawText: string; suggestedProfile: Partial<Profile>; error?: string }`

### `save_document`
Saves a generated resume or cover letter to `data/documents/{jobId}-{type}-{timestamp}.{format}`.
- **Input:** `{ content: string; type: 'resume' | 'cover_letter'; jobId: string; format: 'md' | 'txt' }`
- **Output:** `{ filePath: string }`

### `get_applications`
- **Input:** none
- **Output:** `{ applications: Application[] }`

### `save_application`
Creates or updates an application entry matched by `jobId`.
- **Input:** `Partial<Application> & { jobId: string }`
- **Output:** `{ application: Application }`

### `submit_to_nuworks` *(Phase 1b)*
Navigates to the NUworks application form for a job and submits. Always requires explicit user confirmation before calling. Returns `fallbackUrl` on failure so the user can submit manually.
- **Input:** `{ jobId: string; resumePath: string; coverLetterPath?: string }`
- **Output:** `{ success: boolean; nuworksApplicationId?: string; fallbackUrl?: string; error?: string }`

---

## 7. Claude Skills (Slash Commands)

Skills in `.claude/skills/` are instruction files for Claude. They do not execute code — they tell Claude which MCP tools to call and in what order.

### `/scan`
1. Call `check_session` → if invalid, call `login_nuworks`
2. Call `scrape_nuworks_jobs`
3. Call `get_profile`
4. Score all jobs against the profile (in Claude's context): 0–100 score across major, skills, experiences, coursework; top 3 reasons per job
5. Present ranked list: title, company, deadline, score, reasons
6. Prompt user to select a job or run `/apply`

### `/jobs`
1. Call `get_jobs` + `get_profile`
2. Score and rank (same logic as `/scan` but uses cached data)
3. Surface stale cache warning if `lastScrapedAt` > 3 days ago

### `/apply` *(job ID or title as argument)*
1. Load job details via `get_jobs`; load profile via `get_profile`
2. Generate fully tailored resume in Claude's context
3. Present to user; allow edits via conversation
4. Call `save_document` with finalized resume
5. Generate cover letter
6. Present to user; allow edits
7. Call `save_document` with finalized cover letter
8. Call `save_application` with status `saved`
9. Offer submission (Phase 1b) or save-for-later
10. Sparse profile handling: if `experiences` is empty, generate from coursework + interests; note gap explicitly to user

### `/prep` *(job ID as argument)*
1. Load job and profile
2. Generate ≥5 role-specific interview questions (behavioral, technical, company-specific)
3. For questions user selects: accept draft answer, evaluate against STAR format, return specific feedback
4. Generate company research brief: background, recent news, likely interview focus areas; note any freshness uncertainty
5. Offer mock interview mode: act as interviewer, ask questions one at a time, respond naturally, end with feedback summary

### `/profile`
1. Call `get_profile`; display all fields
2. Accept updates conversationally; call `save_profile` after confirmed changes
3. If user provides PDF path: call `parse_resume_pdf`, review suggestion with user, call `save_profile`

---

## 8. Session & Security

**Encryption:** AES-256-GCM

**Key derivation:** PBKDF2 using `${os.hostname()}:${os.userInfo().username}` as the passphrase with a fixed project-specific salt. Ties encryption to the local machine without requiring a separate password.

**Storage:** `~/.nuworks-session` — home directory, outside project directory, never committed.

**File format:**
```json
{ "iv": "<hex>", "authTag": "<hex>", "data": "<hex>" }
```

**Gitignore requirements:**
```
data/
.nuworks-session
*.session
```

**Shared machine risk:** Documented at `/profile` first run. Users on shared machines should delete `~/.nuworks-session` after each session.

---

## 9. DOM Selector Configuration

`selectors.json` externalizes all NUworks DOM selectors:

```json
{
  "loginSuccessUrl": "https://northeastern-csm.symplicity.com/students/?mode=list&i=jobs",
  "jobListContainer": ".jobs-list",
  "jobItem": ".job-item",
  "jobTitle": ".job-title a",
  "jobCompany": ".employer-name",
  "jobDeadline": ".deadline-date",
  "jobPostedDate": ".posted-date",
  "jobDescription": ".job-description",
  "jobRequirements": ".job-requirements"
}
```

When a selector fails, the scraper returns:
```json
{ "error": "selector_failed", "selector": "<name>", "htmlSnippet": "<context>" }
```
This allows fixing broken selectors by editing `selectors.json` only — no code change needed.

> **Note:** Actual selector values are placeholders. The NUworks DOM must be inspected manually in development to populate correct values before the scraper will work.

---

## 10. Error Handling

| Scenario | Detection | Response |
|----------|-----------|----------|
| NUworks session expired (pre-scrape) | `check_session` returns `{ valid: false }` | Claude prompts re-login; calls `login_nuworks` |
| Session expired mid-scrape | Playwright redirected to login page | Scraper returns `{ error: "session_expired" }`; Claude prompts re-login and retries |
| DOM selector mismatch | Element not found in Playwright | Returns `{ error: "selector_failed", selector: "..." }`; logged to `data/scrape-log.json` |
| PDF parse failure | Exception in pdf-parse | Returns `{ rawText: "", error: "..." }`; Claude asks user to paste resume text manually |
| No jobs in cache | `get_jobs` returns `jobs: []` | Claude: "No jobs cached yet — run /scan to fetch listings" |
| Sparse profile (no experiences) | `experiences` array is empty | Resume generated from coursework + interests; gap noted explicitly to user |
| Submission failure (Phase 1b) | Playwright error or NUworks form validation | Returns `fallbackUrl`; Claude tells user to submit manually |
| `data/` directory missing | File read throws `ENOENT` | Storage helper auto-creates `data/` and `data/documents/` on first access |

---

## 11. Testing Strategy

### Unit tests
- `crypto.ts`: encrypt → decrypt round trip; different machine keys produce different output
- `storage.ts`: read/write/merge JSON; missing file returns default; malformed JSON returns error
- `pdf.ts`: text extracted from valid PDF; empty/corrupt PDF returns graceful error

### Integration tests
- Profile: `save_profile` → `get_profile` → verify round trip
- Jobs: `scrape_nuworks_jobs` output → `get_jobs` → verify schema compliance
- Tracker: `save_application` → update status → `get_applications`

### Manual tests (Playwright — cannot be automated without live NUworks)
- Login: browser opens, 2FA completes, cookies saved
- Scrape: jobs extracted correctly from live NUworks listing page
- Submission (Phase 1b): form filled and submitted on live NUworks

### Test fixtures
```
mcp-server/test/fixtures/
├── profile-sparse.json    ← Persona A: 0 experiences, 2 skills
├── profile-full.json      ← Persona B: 3 experiences, 8 skills
├── sample-resume.pdf
└── jobs-sample.json       ← 20 jobs across relevance levels
```

---

## 12. Observability

Local log files (append-only JSON arrays):

- **`data/scrape-log.json`** — each scrape run: timestamp, job count, new count, selector errors
- **`data/error-log.json`** — tool errors: timestamp, tool name, error type, message

MCP tools write to stderr (not stdout, which is reserved for the MCP protocol). Errors are visible in Claude's tool call output.

---

## 13. Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Language | TypeScript + Node.js | Best MCP SDK support; Playwright is Node-native |
| MCP SDK | `@modelcontextprotocol/sdk` | Official SDK |
| Browser automation | `playwright` | Reliable DOM access; good cookie management API |
| PDF parsing | `pdf-parse` | Simple text extraction; no native dependencies |
| Input validation | `zod` | Runtime schema validation for all MCP tool inputs |
| Encryption | Node.js built-in `crypto` | No external dependency; AES-256-GCM |
| Storage | Local JSON files | No DB setup needed for Phase 1; easy to inspect |
| AI model | `claude-sonnet-4-6` | Used by Claude directly; MCP server does not call the Claude API |

---

## 14. Implementation Plan & Estimates

### Phase 1a — P0 Core

| Task | Points |
|------|--------|
| MCP server scaffold (TypeScript, package.json, tsconfig, stub tools) | 2 |
| Shared TypeScript types | 1 |
| Storage helpers (typed JSON read/write, auto-create data/) | 1 |
| Cookie encryption (AES-256-GCM, machine-derived key) | 3 |
| `login_nuworks` tool (Playwright browser window, save cookies) | 3 |
| `check_session` tool | 2 |
| `scrape_nuworks_jobs` tool (DOM extraction, selector config) | 5 |
| `parse_resume_pdf` tool | 2 |
| `get_profile` + `save_profile` tools | 1 |
| `get_jobs` tool | 1 |
| `save_document` tool | 1 |
| `/profile` Claude skill | 2 |
| `/scan` Claude skill (scrape + score + rank) | 3 |
| `/jobs` Claude skill (cached + score + rank) | 2 |
| `/apply` Claude skill (resume + cover letter + sparse profile handling) | 3 |
| Unit + integration tests | 3 |
| **Phase 1a total** | **35** |

### Phase 1b — P1 Features

| Task | Points |
|------|--------|
| `save_application` + `get_applications` tools | 1 |
| `/prep` Claude skill (questions + coaching + brief + mock interview) | 5 |
| `submit_to_nuworks` tool (Playwright form fill + submit) | 5 |
| Submission fallback (return NUworks URL on failure) | 1 |
| Tests for tracker + submission | 2 |
| **Phase 1b total** | **14** |

**Total Phase 1: 49 points**

**Critical path:** `check_session → login_nuworks → scrape_nuworks_jobs → get_jobs → get_profile → /scan`

The scraper (5pts) is the highest-risk task — NUworks DOM must be inspected manually to populate `selectors.json` with correct values. This should be done first.

---

## 15. Alternatives Considered

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| Chrome extension instead of Playwright MCP | Natural 2FA, no session file | Can't run scheduled background scrapes | Rejected — scheduled scraping is core |
| MCP server calls Claude API for generation | Self-contained | Extra cost, extra latency, loses conversation context | Rejected — Claude handles generation in its own context |
| SQLite instead of JSON files | Queries, transactions, indexing | DB setup overhead; harder to inspect/debug | Deferred to Phase 2 if complexity grows |
| Python instead of TypeScript | Familiar for data work | Weaker MCP SDK; Playwright less idiomatic | Rejected |
