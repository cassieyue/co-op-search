# Co-op Search

Connect to Northeastern's co-op job listing and find jobs that match interest and experience, tailor resume to the job, and apply to the job.

---

## Project context

This is a PM-led, AI-assisted build. The product manager drives all phases and reviews AI-generated outputs before proceeding. Code is written with learning in mind — all files include file-level comments, function comments, and inline explanations of non-obvious logic.

---

## Project structure

```
co-op-search/
├── CLAUDE.md          ← you are here
├── pm/                ← PM deliverables (briefs, PRDs, user stories, roadmap, rollout)
├── design/            ← design deliverables (UX brief, wireframes, handoff)
├── dev/               ← dev documentation (tech spec, API spec, dev plan, test plan)
└── src/               ← application code (scaffolded by /tech-stack)
    ├── app/           ← pages and API routes
    ├── components/    ← reusable UI components
    ├── lib/           ← utilities and helpers
    ├── hooks/         ← custom hooks
    └── types/         ← type definitions
```

`dev/` is documentation only. All application code lives in `src/` (or the framework equivalent) at the project root.

---

## Output paths

When any skill generates output in this project, **save it to the corresponding file below** after presenting it to the user. Always confirm the file was written. Update the **Status** and **Last updated** fields at the top of the file.

| Skill | Save to |
|-------|---------|
| `/brief` | `pm/brief.md` |
| `/prd` | `pm/prd.md` |
| `/user-story` | `pm/user-stories.md` |
| `/competitive-analysis` | `pm/competitive-analysis.md` |
| `/prioritization` | `pm/prioritization.md` |
| `/roadmap` | `pm/roadmap.md` |
| `/rollout` | `pm/rollout.md` |
| `/ux-brief` | `design/ux-brief.md` |
| `/wireframe-spec` | `design/wireframe-spec.md` |
| `/design-review` | `design/design-review.md` |
| `/usability-test` | `design/usability-test-plan.md` |
| `/design-handoff` | `design/design-handoff.md` |
| `/tech-stack` | `dev/tech-stack.md` |
| `/arch-design` | `dev/arch-design.md` |
| `/tech-spec` | `dev/tech-spec.md` |
| `/api-spec` | `dev/api-spec.md` |
| `/dev-plan` | `dev/dev-plan.md` |
| `/test-plan` | `dev/test-plan.md` |
| `/deployment` | `dev/deployment.md` |

---

## Agent context paths

When agents need to find project documents or code, look here:

| Agent | Documents | Code |
|-------|-----------|------|
| `prd-reviewer` | `pm/prd.md` | — |
| `requirements-gap-finder` | `pm/prd.md`, `pm/user-stories.md` | — |
| `competitive-analyst` | `pm/competitive-analysis.md` | — |
| `pm-design-reviewer` | `pm/prd.md`, `pm/user-stories.md`, `design/design-handoff.md` | — |
| `ux-reviewer` | `design/wireframe-spec.md`, `design/design-handoff.md` | — |
| `user-research-planner` | `pm/prd.md`, `design/ux-brief.md` | — |
| `pm-tech-reviewer` | `pm/prd.md`, `dev/tech-spec.md` | — |
| `tech-spec-reviewer` | `pm/prd.md`, `dev/tech-spec.md`, `dev/arch-design.md` | — |
| `solution-analyst` | `pm/prd.md`, `dev/tech-spec.md` | `src/`, `package.json` |
| `arch-reviewer` | `dev/arch-design.md`, `dev/tech-spec.md` | `src/` |
| `code-reviewer` | `dev/tech-spec.md`, `pm/user-stories.md` | `src/` |
| `security-reviewer` | `dev/tech-spec.md`, `dev/api-spec.md` | `src/` |
| `test-case-generator` | `pm/user-stories.md`, `design/design-handoff.md` | `src/` |

*Code paths are populated after `/tech-stack` scaffolds the project. Update if your framework uses different conventions.*

---

## Project status

| Phase | Deliverable | Status |
|-------|------------|--------|
| Setup | Tech stack chosen | Done (documented 2026-05-31) |
| Setup | Code scaffold | Done |
| PM | Feature Brief | Done |
| PM | PRD | Done |
| PM | User Stories | Done |
| PM | Competitive Analysis | Not started |
| PM | Prioritization | Skipped (covered in PRD MoSCoW + roadmap) |
| PM | Roadmap | Done |
| PM | Rollout Package | Skipped (solo tool; revisit for Phase 2 expansion) |
| Design | UX Brief | Skipped (Phase 1 — no UI; revisit for Phase 2) |
| Design | Wireframe Spec | Skipped (Phase 1 — no UI; revisit for Phase 2) |
| Design | Design Review | Skipped (Phase 1 — no UI; revisit for Phase 2) |
| Design | Usability Test Plan | Skipped (Phase 1 — no UI; revisit for Phase 2) |
| Design | Design Handoff | Skipped (Phase 1 — no UI; revisit for Phase 2) |
| Dev | Architectural Design | Skipped (covered in Tech Spec) |
| Dev | Tech Spec | Done (updated 2026-05-31) |
| Dev | API Spec | Not started |
| Dev | Dev Plan | Not started |
| Dev | QA Test Plan | Not started |
| Dev | Deployment Guide | Not started |

### Phase 1 remaining features

| Feature | Status | Notes |
|---------|--------|-------|
| Interview prep — question generation | Not started | `/prep` skill file exists as spec only; no MCP tools or session storage |
| Interview prep — STAR answer coaching | Not started | Part of `/prep`; same gap |
| Interview prep — company research brief | Not started | Part of `/prep`; same gap |
| Interview prep — mock interview mode | Not started | Part of `/prep`; same gap |
| Application tracker command | Not started | `tracker.ts` + MCP tools built; needs `/tracker` skill to view/manage |
| NUworks submission | Not started | `submitter.ts` built; not wired into `/apply` flow |

Update this table as deliverables are completed — change status to **In progress**, **Done**, or **Skipped**.

### Known limitations

| Area | Limitation | Recommendation |
|------|-----------|----------------|
| Job cache — stale postings | ~~Cache never removes expired jobs or updates changed postings.~~ Fixed (2026-06-03) — each `/scan` now refreshes active job fields and marks jobs no longer returned by NUworks as expired. Expired jobs are hidden from results but kept in the cache for application history. | — |
| Job cache — storage format | Jobs are stored as a flat JSON file. The entire file is read into memory and rewritten on every operation. Gets slow as the cache grows; no indexing or partial reads. | Migrate to SQLite before Phase 2 — single local file, supports indexing and partial reads, no added infrastructure. |
| Match scoring — not persisted | ~~Scores are recalculated by Claude on every `/scan` and `/jobs` call across all cached jobs.~~ Fixed (2026-06-15) — scores are persisted to the cache after first scoring and reused on all subsequent calls. `/scan` and `/jobs` skip already-scored jobs. `SCORE_ALL=1` forces a full re-score. | — |
