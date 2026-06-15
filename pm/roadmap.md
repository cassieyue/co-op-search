# Roadmap

**Project**: Co-op Search
**Status**: In progress
**Last updated**: 2026-06-15

---

## Delivery Strategy

The product ships in two phases:

- **Phase 1 — Claude Plugin:** Build core functionality as a Claude MCP server (agents + skills). Claude acts as the conversational interface. Goal is to prove the end-to-end workflow works — scraping, matching, tailoring, submission, and interview prep — without UI investment.
- **Phase 2 — Web UI:** Wrap the proven Phase 1 functionality in a web interface accessible to all co-op students. Design decisions are informed by what was learned in Phase 1.

---

## Phase 1 — Claude MCP Plugin

**Goal:** A working end-to-end workflow operable entirely through Claude.

**Definition of done:** A student can run a slash command in Claude, see ranked NUworks listings, generate a tailored resume and cover letter, submit an application, and access interview prep — all without leaving Claude.

| Feature                                                   | Priority | Status       | User Stories |
| --------------------------------------------------------- | -------- | ------------ | ------------ |
| NUworks MCP scraper (Playwright, every 2–3 days)          | P0       | Done         | US-02        |
| Student profile setup — resume parse + onboarding        | P0       | Done         | US-01        |
| Student profile — multi-resume synthesis                  | P0       | Done         | US-01        |
| Student profile — project file ingestion (PDFs)          | P0       | Done         | US-01        |
| Student profile — GitHub/website URL ingestion           | P0       | Done         | US-01        |
| Student profile — stale profile reminders                | P0       | Done         | US-01        |
| Personalized job matching (scored, with reasons)          | P0       | Done         | US-03        |
| AI resume tailoring (Claude generates, user edits)        | P0       | Done         | US-04        |
| AI cover letter generation                                | P0       | Done         | US-05        |
| Application tracker (title, company, date, status, notes) | P1       | Not started  | US-07        |
| Interview prep: AI question generation                    | P1       | Not started  | US-10        |
| Interview prep: answer coaching (STAR feedback)           | P1       | Not started  | US-11        |
| Interview prep: company research brief                    | P1       | Not started  | US-12        |
| Interview prep: mock interview mode                       | P1       | Not started  | US-13        |

---

## Phase 2 — Web UI

**Goal:** Make the tool usable by any Northeastern co-op student without requiring Claude CLI access.

**Prerequisite:** Phase 1 is complete and core functionality is validated.

| Feature | Priority | Notes |
|---------|----------|-------|
| Student profile onboarding UI | P0 | Replaces CLI onboarding |
| Job list with match scores and filters | P0 | Visual ranking UI |
| Resume editor (inline editing of AI output) | P0 | Replaces text-based editing |
| Cover letter editor | P0 | |
| Direct NUworks submission via Playwright | P0 | US-06; same Playwright backend, triggered from UI |
| Application tracker view | P0 | |
| Interview prep suite UI | P0 | All four features with conversational UI for mock interview |
| Saved jobs + deadline alerts | P1 | US-08, US-09 |
| Resume version history | P2 | US-14 |
| Match explanation detail | P2 | US-15 |

---

## Future Consideration (Post-v1)

- Expand to other job platforms (LinkedIn, Handshake)
- Browser extension for NUworks overlay
- Calendar integration for interview scheduling
- Export application package (US-16)
- **LLM Wiki knowledge layer** — build a persistent, compounding knowledge base on top of the job data. Rather than re-scoring raw postings on every query, maintain wiki pages per company (what they hire for, culture, past roles seen) and per role type (skill clusters, pay ranges, which companies post these). Grows richer across co-op cycles. See design reference: `~/projects/claude-references/llm-wiki-karpathy.md`. Not a replacement for the current matching system — a layer on top for interview prep context and cross-cycle memory.
