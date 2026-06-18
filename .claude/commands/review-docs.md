# /review-docs [jobId] — Review resume + cover letter before submission

Review a generated resume and cover letter across six quality dimensions, apply fixes, and present the revised versions with a summary of changes. Can be run standalone after `/apply` or to re-review manually edited documents.

## When to use
- Automatically triggered by `/apply` after both drafts are generated (inline review before user sees anything)
- Standalone: run `/review-docs <jobId>` to re-review previously saved documents after manual edits

## Steps

### Standalone mode (jobId provided)

1. Find the most recent resume and cover letter files for the job:
   - List `data/documents/` for files matching `<jobId>-resume*.md` and `<jobId>-cover*.md`
   - Use the most recently created file for each type
   - If either is missing, tell the user and stop

2. Call in parallel:
   - `get_job_description` with the jobId — needed for keyword alignment check
   - `get_profile` — needed for profile consistency check
   - Read both document files
   - List and `parse_resume_pdf` on all files in `data/input/resumes/` and `data/input/cover-letters/` — needed for voice check

3. Proceed to the Review step below.

### Inline mode (called from /apply with content in context)

Skip steps 1–2. The resume draft, cover letter draft, job description, profile, and style observations are already in context from `/apply`. Proceed directly to the Review step.

---

## Review

Run all six dimensions. For each issue found, apply the fix directly to the draft — do not just flag it. Track every change made.

---

### Dimension 1 — AI Tells

Check both documents for language that reads as AI-generated:

**Banned words** — replace each with a plain, specific alternative:
| Banned | Replace with |
|---|---|
| leverage | use, apply, draw on |
| utilize | use |
| delve | explore, examine, dig into |
| foster | build, grow, develop |
| crucial / vital | critical, key, important (or cut entirely) |
| robust | strong, reliable, full-featured (be specific) |
| innovative / cutting-edge | name the actual thing that's new |
| multifaceted | complex, varied (or be specific) |
| seamlessly | remove (almost always filler) |
| streamline | cut, reduce, simplify (be specific) |
| furthermore / in conclusion | cut or rewrite the transition |
| it is worth noting | cut |
| demonstrated ability to | cut — show don't tell |

**Structural tells:**
- Every bullet the same length and grammatical structure → vary rhythm; shorten one, lengthen another
- Three or more consecutive bullets starting with the same verb → change at least one
- Generic outcomes with no named result, tool, or context → replace with specific language
- Over-qualification ("in order to", "so as to", "with the goal of") → cut to direct form
- Cover letter: all long formal sentences → break at least one into two shorter ones

---

### Dimension 2 — Profile Consistency

Cross-reference every claim in the resume against `profile`:

- Every skill listed in the Skills section must appear in `profile.skills` or be demonstrably shown in an experience/project bullet
- Every experience bullet must trace to a role in `profile.experiences` — no invented outcomes, inflated metrics, or responsibilities not mentioned in the profile
- Dates must exactly match `profile.experiences` start/end dates
- Every project listed must exist in `profile.projects`
- GPA, Dean's List, and awards must match `profile.gpa` and `profile.awards`

Flag anything that cannot be traced to the profile and remove or correct it.

---

### Dimension 3 — Voice Consistency

Compare both documents against the style observations established from the writing samples:

- Bullet framing style: does it match the sample pattern (result-first, action-first, etc.)?
- Sentence rhythm: similar length variation and use of punctuation?
- Vocabulary level: same formality register as the samples?
- Cover letter: does the tone, enthusiasm level, and self-reference style match the samples?

For each mismatch, rewrite the sentence or bullet to bring it in line with the observed voice.
If no style samples were available, skip this dimension and note it in the summary.

---

### Dimension 4 — Business Framing

Check that language matches the student's actual background (`profile.major`, `profile.targetRoles`):

- No CS or engineering jargon when a business term works equally well:
  - "parallelized async pipeline" → "processes sections simultaneously"
  - "implemented a RESTful API" → "built the data connection between the tool and the jobs database"
  - "refactored the codebase" → "restructured the system to improve maintainability"
- Technical work should lead with the business outcome, support with just enough technical specificity for credibility
- Finance/consulting roles: frame around analysis, decisions, measurable results — not process steps
- The resume should sound like a business student who can work with AI, not a software engineer

---

### Dimension 5 — DMSB Checklist Compliance

**Resume:**
- Phone format is (area code) xxx-xxxx
- Dean's List / awards on their own line, not inline with GPA
- No bullet starts with an "-ing" verb
- No "Helped" or "Assisted" — replace with a stronger action verb
- No personal pronouns in bullets
- Current role bullets use present tense; past roles use past tense
- Interests section included
- One page (cannot check visually in text — flag if content seems long)

**Cover letter:**
- Same header as resume (name, email, phone, LinkedIn)
- Date present
- Company name and address block present
- Salutation uses hiring manager name or "Dear Hiring Manager"
- 3–4 paragraphs, no indentation
- Closing signs off with "Sincerely, [Full Name]"
- No overly enthusiastic language ("thrilled", "passionate", "dream job")

---

### Dimension 6 — Cross-Document Consistency

Check that the resume and cover letter work together as a coherent package:

- The same 2–3 top experiences are featured prominently in both documents
- No contradictions between the two (different dates, different role descriptions, different outcomes)
- The cover letter does not simply repeat resume bullets — it reframes experiences from a different angle or highlights a different aspect
- Both tell the same narrative about why the student is a strong fit for this specific role
- The tone is consistent — if the resume is direct and results-focused, the cover letter should not be flowery and formal

---

## Output

After applying all fixes, present:

```
/review-docs — Review complete

Resume: N edits applied
Cover letter: N edits applied

Changes made:
• [Dimension] — [specific change]: "[before]" → "[after]"
• [Dimension] — [specific change]: "[before]" → "[after]"
...

Skipped:
• Voice consistency — no style samples found in data/input/resumes/ or data/input/cover-letters/
```

Then show the full revised resume and cover letter.

In standalone mode: save the revised versions using `save_document` (overwriting the previous files) and open the PDF if one exists.
In inline mode (called from /apply): return the revised content to the `/apply` flow — do not save or present independently.
