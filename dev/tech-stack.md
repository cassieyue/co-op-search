# Tech Stack

**Project**: Co-op Search
**Status**: Done
**Last updated**: 2026-05-31

---

## Runtime

| Component | Choice | Version |
|-----------|--------|---------|
| Language | TypeScript | ^5.3 |
| Runtime | Node.js | ^20 |
| Module format | ESM (`"type": "module"`) | — |

## MCP Server

| Component | Choice | Rationale |
|-----------|--------|-----------|
| MCP SDK | `@modelcontextprotocol/sdk` | Official SDK; stdio transport |
| Input validation | `zod` | Runtime schema validation for all tool inputs |

## NUworks Integration

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Job fetching | Node.js built-in `fetch` | Calls `GET /api/v2/jobs` — no extra dependency needed |
| Credential capture | `playwright` (Chromium, headed) | Intercepts the first `/api/v2/jobs` request after user logs in to capture `Authorization` + cookies automatically |
| Credential storage | Node.js built-in `crypto` (AES-256-GCM) | Encrypted at rest; key derived from machine hostname + username via PBKDF2 |

> Playwright is used only for credential capture (`/login`) and Phase 1b form submission. It is not used for job fetching.

## Data

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Storage | Local JSON files | No DB setup for Phase 1; easy to inspect/debug |
| PDF parsing | `pdf-parse` | Simple text extraction; no native dependencies |

## AI

| Component | Choice | Notes |
|-----------|--------|-------|
| Model | `claude-sonnet-4-6` | All scoring, ranking, resume/cover letter generation, and interview prep run in Claude's context window — the MCP server does not call the Claude API directly |

## Project Tooling

| Tool | Purpose |
|------|---------|
| `tsc` | TypeScript compilation; output to `dist/` |
| `jest` + `ts-jest` | Unit and integration tests |
| `.mcp.json` | Registers the MCP server with Claude Code on project open |
| `.claude/commands/` | Project slash commands: `/login`, `/scan`, `/jobs`, `/apply`, `/prep`, `/profile` |
