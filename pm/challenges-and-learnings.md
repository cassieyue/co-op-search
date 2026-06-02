# Challenges & Learnings

**Project**: Co-op Search
**Last updated**: 2026-06-02

A running record of the decisions, pivots, bugs, and lessons encountered at each stage of building this project.

---

## Phase 1 — Discovery & Problem Definition

### Challenge: NUworks has no public API
The original brief assumed a scraper would be needed ("no public API; will need to scrape NUworks listings") and the first implementation used Playwright to drive a real browser and extract job data from the DOM. This worked in theory but was fragile — tied to specific CSS selectors that would break whenever NUworks updated its UI.

**Learning:** Always inspect DevTools before building a scraper. NUworks runs on Symplicity CSM, which exposes a clean REST API (`/api/v2/jobs`) that returns structured JSON. The DOM scraping approach was abandoned entirely in favor of direct API calls — sub-second fetch time, 1736 jobs, no browser required. The REST API was not documented anywhere; it was discovered by inspecting network requests in the browser.

---

## Phase 2 — Architecture Decision

### Challenge: Choosing the right delivery format for Phase 1
A web application (Next.js, database, auth) would have taken weeks to scaffold and much of the work would be UI plumbing unrelated to validating the core idea (job matching, resume tailoring, application workflow).

**Learning:** Using Claude as the UI via a Claude MCP plugin let the project skip the frontend entirely in Phase 1. The MCP server handles I/O only (API calls, file reads/writes); Claude handles all reasoning, ranking, generation, and user interaction through conversation and slash commands. This approach validated the full end-to-end workflow in a fraction of the time. The tradeoff is that it only works for people with Claude Code — Phase 2 will wrap the same backend in a real UI.

---

## Phase 3 — Scaffolding & Skills Discovery

### Challenge: Slash commands not appearing in Claude Code
The skills (slash commands) were initially placed in `.claude/skills/` based on the project template. They never appeared in the Claude Code command list, and `/scan`, `/apply`, etc. had no effect.

**Learning:** Claude Code discovers project slash commands from `.claude/commands/`, not `.claude/skills/`. Moving the files — a pure rename — immediately made all commands available. The `.claude/skills/` directory is used by a different system (FleetView/harness); Claude Code CLI uses `commands/`. Worth checking the exact discovery path for any tool you're building on before naming conventions get embedded everywhere.

---

## Phase 4 — Credential Management

### Challenge: Automating login through NUworks SSO + 2FA
The original plan was to automate the full login flow with Playwright — navigate to NUworks, fill credentials, handle 2FA automatically. 2FA makes this impossible to fully automate without SMS/email interception, which is out of scope.

**Pivot 1 — cURL import:** The first working approach was to have the user log in manually in their browser, then copy a network request from DevTools as a cURL command and paste it into Claude. The `import_credentials` tool parses the `Authorization` header and session cookies from that cURL string, encrypts them, and saves them to `~/.nuworks-session`. This completely eliminates browser automation for credential setup and handles 2FA naturally because the user has already completed it.

**Learning:** For any system that requires SSO or 2FA, leaning on the user's existing authenticated browser session is almost always simpler and more robust than trying to automate the login flow. The cURL copy-paste flow takes about 30 seconds and requires no additional dependencies.

---

## Phase 5 — Login Tool (Playwright-based)

After shipping the cURL approach, a `login_nuworks` tool was added to provide a more guided experience — open a browser window, let the user log in, capture the cookies automatically.

### Challenge 1: Request interception didn't work
The first implementation used Playwright's request interception to capture the `Authorization` header when the browser made its first authenticated API call. This approach depended on NUworks automatically firing a specific API request after login, which it didn't do consistently.

**Pivot:** Replaced request interception with polling `page.url()`. Once the URL matched `/students/app` (the post-login landing page), cookies were extracted directly from the browser context. No dependency on a specific API request being fired.

### Challenge 2: `page.goto()` blocked on SSO redirect chain
The second bug: `page.goto('https://nuworks.northeastern.edu')` waited for the full navigation to complete before returning — which included the SSO redirect chain and 2FA. The URL polling loop that was supposed to detect the post-login state never ran because `goto` was blocking until the user had already finished logging in.

**Fix:** Added `waitUntil: 'commit'` to `page.goto()`. This returns immediately after the initial navigation request commits, before any redirects complete, so the polling loop starts right away and correctly detects when the user reaches the landing page.

**Learning:** Playwright's default `waitUntil: 'load'` waits for the full redirect chain plus all resources. For flows where you want to take action during navigation (e.g. during SSO), `'commit'` or `'domcontentloaded'` are much better choices.

### Challenge 3: Command naming conflict
The login slash command was initially named `/login`. This conflicted with a global `/login` command from another system already loaded in Claude Code.

**Fix:** Renamed to `/co-op-login`, then again to `/nuworks-login` to make the scope explicit. The final name is unambiguous: it logs into NUworks specifically, not a generic login command.

**Learning:** Slash command names in Claude Code are global — all loaded projects and global skills share one namespace. Use specific, prefixed names from the start to avoid collisions.

---

## Phase 6 — NUworks REST API Field Mapping

### Challenge: `search_jobs` returned an empty array despite 1236 total jobs
The first working version of the scraper correctly hit the Symplicity API and got a valid response with `recordsTotal: 1236`, but the `jobs` array was always empty. The code was looking for jobs under `response.results`, which is what the API documentation and similar Symplicity integrations suggested.

**Root cause:** The actual NUworks API returns jobs under `response.models`, not `response.results` or `response.items`. All field names were also wrong — discovered via DevTools inspection:

| Expected | Actual |
|----------|--------|
| `title` | `job_title` |
| `company` | `name` (nested in employer object) |
| `description` | `job_desc` |
| `location` | `job_location` |
| `payRange` | derived from `compensation_from` + `compensation_to` |
| `isQualified` | `"Not Qualified"` string (not a boolean) |

**Fix:** Updated `mapApiJob()` in `scraper.ts` to use the correct keys; added a string check for `isQualified` (`value !== "Not Qualified"`).

**Learning:** Never assume REST API field names from documentation or convention when you have DevTools available. Inspect actual network responses and test the field mapping with a live response before declaring the scraper done. The Symplicity API in particular diverges from typical REST conventions.

---

## Phase 7 — Security

### Challenge: Credential file readable by other users
The `~/.nuworks-session` file storing encrypted credentials was created with default permissions (typically `0644`), meaning any user on the same machine could read it.

**Fix:** Applied `0600` permissions on write so only the file owner can read it.

**Learning:** Any file storing credentials or session data — even encrypted — should be `0600` at creation time. Don't rely on the user's umask.

---

## Phase 8 — Distribution

### Challenge: Project only worked on the original machine
Three problems blocked anyone else from using the project after cloning:
1. `.mcp.json` had a hardcoded absolute path (`/Users/cassiayue/...`) in the `args` field — the MCP server wouldn't start on any other machine.
2. No committed `.claude/settings.json` — every new user would have to manually approve all 11 MCP tool permissions one by one.
3. No README — no instructions on how to build and run the project.

**Fix:**
- Changed `.mcp.json` to use a relative path (`./mcp-server/dist/index.js`)
- Created `.claude/settings.json` (committed) with all MCP tool permissions pre-approved
- Added `README.md` with setup instructions, command reference, and first-run guide

**Learning:** Test the install flow as a new user before considering a project "done." The hardcoded path was obvious in retrospect but easy to miss when you're only ever running the project from one machine. Committed `settings.json` is the right place for permissions that every user of the project should have — `settings.local.json` is for personal or machine-specific overrides only.

---

## Recurring Patterns

| Pattern | Instances |
|---------|-----------|
| Assumption about API structure was wrong; DevTools had the truth | REST API key (`results` vs `models`), field names, auth header format |
| First automation approach was fragile; second approach used a simpler mechanism | Playwright DOM → REST API; request interception → URL polling |
| Default behavior of a tool blocked the use case; needed a non-default option | `page.goto` `waitUntil: 'load'` → `'commit'` |
| Naming assumed a private namespace that was actually shared | `/login` slash command naming conflict |
| Only tested on one machine; broke on others | Hardcoded absolute path in `.mcp.json` |
