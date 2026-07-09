# /apply [job number or title] — Resume + cover letter workflow

Generate a tailored, reviewed resume and cover letter for a specific job.

## Steps

1. Resolve the job from the cached list by the number or title provided. Call `get_jobs` if needed.
   Confirm the job with the user before proceeding.

2. Call in parallel:
   - `get_job_description` — full requirements, responsibilities, and keywords
   - `get_profile` — student background, experiences, projects, skills
   - `get_applications` — check for an existing application to this job

   If `get_applications` shows the student already applied: "You've already applied to this role on [date]. Want to generate updated documents anyway?" Stop unless confirmed.

3. **Sparse profile handling:** If `experiences` is empty:
   - Warn: "Your profile has no work experience — I'll build from coursework and projects, but add roles via `/profile` for stronger applications."
   - Use `coursework` and `projects` as the primary experience content.

3b. **Content sufficiency check and profile enrichment** — before writing anything, run all three phases:

   **Phase A — Map JD requirements to profile**
   - Extract the top 5–8 must-have requirements from the job description (required skills, responsibilities, tools — not nice-to-haves)
   - For each requirement, find the best matching profile entry (experience, project, or course)
   - Label each match: **Primary** (strong direct match) · **Supporting** (partial match) · **Gap** (no profile evidence at all)
   - Show the mapping table to the user:
     ```
     JD requirement         → Profile match            Match
     ─────────────────────────────────────────────────────────
     [requirement]          → [experience/project]     Primary / Supporting / Gap
     ```

   **Phase B — Sufficiency check for Primary and Supporting matches**
   For each Primary or Supporting match, check the matched profile entry against this sufficiency checklist:
   - **Experience:** specific tasks described (2+) · tool or software named · scale or number present · outcome or result stated · stakeholders mentioned
   - **Project:** goal stated · your specific contribution · methods or approach · tools named · outcome described
   - **Course:** key topics covered · notable assignment or project · tools used

   An entry is **thin** if it is missing 2+ checklist items (experience/project) or 1+ items (course). For each thin entry, **stop and ask before generating** — one entry at a time, ask only about the missing items:

   > "Your [role/project/course] is the best match for '[JD requirement]' but the profile doesn't have enough detail to write specific bullets. Quick questions:
   > - [Tasks/goal/topics missing]: What were your main responsibilities / what problem were you solving / what subjects did the course cover?
   > - [Tools missing]: What tools, software, or platforms did you use?
   > - [Scale/outcome missing]: Any numbers — team size, volume, a percentage improvement, a named deliverable?
   > - [Only ask about what's actually missing — skip items already present in the profile]"

   After the user responds:
   - Draft 1–3 bullet additions using their exact words — no embellishment, no added specifics they didn't state
   - Show the proposed additions: "Here's how I'd capture that:" and ask them to confirm or correct
   - **Call `save_profile`** to persist the update to the profile entry before proceeding
   - Use the enriched profile content when generating the resume in step 7

   **Phase C — Handle Gap items (no matching profile entry)**
   For any requirement with no matching profile entry at all:
   - Do not fabricate an experience, project, or skill to cover it
   - Tell the user plainly: "The JD asks for [requirement] — your profile doesn't have a matching experience or project. I'll leave that uncovered rather than stretch something thin."
   - **Record the gap in the profile** by calling `save_profile` to append to `developmentAreas`:
     ```json
     { "skill": "[JD requirement]", "source": "[Company] — [Job Title]", "date": "[today]" }
     ```
     This builds a running list of skills the user can develop through future coursework, projects, or roles.
   - In the resume: omit rather than misrepresent. Do not reframe an unrelated experience as covering this gap.

4. **Read style samples** — check for a cached analysis first:

   **Cache hit** — if `data/style-cache.json` exists: read the stored observations and proceed directly to step 5. No parsing needed.

   **Cache miss** — if `data/style-cache.json` is absent, run the full analysis and write the cache before proceeding:
   - List all files in `data/input/resumes/` and `data/input/cover-letters/`
   - Call `parse_resume_pdf` on every file found in parallel; discard empty results
   - Analyze all parsed samples together for:
     - **Bullet style**: result-first vs. action-first, use of numbers, specificity level
     - **Sentence structure**: length, rhythm, use of dashes or semicolons
     - **Vocabulary**: preferred verbs, jargon tolerance, formality level
     - **Cover letter voice**: how enthusiasm is expressed, paragraph transitions, self-reference style
   - Summarize in 3–5 concrete style observations
   - Write `data/style-cache.json` with the observations and the list of files analyzed (paths + mtimes), so future runs can skip this step
   - If no samples found: proceed with professional co-op tone and note it

5. **Research the company** — for cover letter authenticity:
   - From the job description, extract the company name, stated mission or values, and what the role is designed to accomplish
   - Identify 1–2 specific, concrete things about the company to reference naturally in the cover letter (not generic praise)
   - If the description is thin on company detail, note what you do know and keep the opening grounded in the role itself

6. **Establish tone register** from `profile.major` and `profile.targetRoles`:
   - Business / finance / consulting student → business outcomes first; no engineering jargon
   - Applying to an AI or tech role → lead with business impact; include just enough technical specificity for credibility; avoid CS terms when plain business language works equally well
   - Applying to finance or consulting → frame around analysis, decisions made, and measurable results
   - The documents should reflect who the student is, not try to impersonate a profile they don't have

7. **Generate the resume draft** — do not present to the user yet:
   - Highlight experiences and skills that match the job description requirements
   - Reorder bullets so the most relevant appear first
   - **JD keyword mapping:** For each bullet, reframe using JD vocabulary where it accurately describes the work
     - Allowed: swap a verb or add a JD term when it genuinely fits the work described
     - Not allowed: add tools, metrics, responsibilities, or outcomes not stated in the profile
   - **Anti-fabrication guardrail:** Every metric, tool, responsibility, and outcome must trace back to a profile entry verbatim. When the profile is vague, write a vaguer-but-true bullet rather than a specific-but-invented one. No exceptions.
   - Apply style voice from step 4 and tone register from step 6
   - Apply DMSB Resume Checklist and AI detection rules (see below)

8. **Generate the cover letter draft** — do not present to the user yet:
   - Apply DMSB Cover Letter Checklist (see below)
   - Use company research from step 5 in the opening paragraph
   - Apply style voice from step 4 and tone register from step 6
   - Do not repeat resume bullets verbatim — reframe experiences from a different angle
   - Apply AI detection rules (see below)

9. **Review both drafts** — apply the full `/review-docs` checklist before showing anything to the user:
   - AI tells: flag and fix banned words, perfect parallelism, consecutive same-verb bullets, generic outcomes
   - Profile consistency: every claim in the resume must trace to a profile experience, project, skill, or course — no invented outcomes or inflated metrics; any content added via step 3b enrichment must have been saved to the profile before it appears in the resume
   - Voice consistency: both documents match the style observations from step 4
   - Business framing: no CS/engineering jargon; technical work described in business terms
   - DMSB checklist compliance (resume and cover letter)
   - Cross-document consistency: same top 2–3 experiences emphasized in both; no contradictions; cover letter reframes rather than repeats
   - Gap coverage: no resume bullet attempts to cover a Phase C gap — if one slipped through, remove it

   For each issue found, apply the fix directly. Track changes.

   **AI pattern check** — write the drafted resume to a scratch `.md` file and run:
   ```
   python3 scripts/ai_pattern_check.py <scratch-file-path>
   ```
   This checks burstiness (bullet-length variance), em-dash density, repeated opening verbs, comma+"-ing" outcome-clause overuse, and banned words — the same signals real AI detectors use, computed locally with no external API. Fix every ⚠ flag directly in the draft, then re-run until the report is clean (or gerund-ending is under 30%, since occasional use is fine — only overuse is the tell). This is heuristic, not a real detector score — do not tell the user it guarantees passing any specific tool.

10. **Present both documents together** — resume first, then cover letter on the same turn.
    Show a brief review summary above them:
    ```
    Review complete — N edits applied
    • AI tells fixed (N): [what was changed]
    • Business framing: [N adjustments]
    • Cross-document: [N adjustments]
    • DMSB: ✓ / [what was fixed]

    JD coverage:
    • [JD requirement] → [profile match] — bullet used: "[first few words…]"
    • [JD requirement] → [profile match] — bullet used: "[first few words…]"
    • Gap recorded: [JD requirement] — saved to your profile development areas
    ```

    If any gaps were recorded, add after the summary block:
    > "I've added [N] gap(s) to your profile under Development Areas: [list]. These are skills or experiences the role asked for that your profile doesn't yet cover. You can build toward them through coursework, personal projects, or future roles — run `/profile` to view or edit them."

11. Allow edits on either document conversationally. Re-run the review checklist silently after each round of edits. Iterate until the user confirms both.

12. Call `save_document` with `type: "resume"`, `format: "md"`, `jobId`, and confirmed resume content.

    Then generate a PDF using headless Chrome. The resume **must be exactly 1 page with equal top and bottom margins** — enforce this automatically.

    **File naming:** name the HTML/PDF `data/documents/<profile.name>_<jobId>-resume.html` / `.pdf` — e.g. `Cassia Yue_capitalone-product-dev-2027-resume.pdf`. Apply the same `<profile.name>_` prefix to the cover letter HTML/PDF in step 13.

    **Standard HTML template** — use these exact CSS values as the starting point for every resume:
    ```css
    body       { font-family: "Garamond","Georgia",serif; font-size: 10pt; padding: 0.44in 0.55in 0.44in 0.55in; }
    .name      { font-size: 19pt; font-weight: bold; text-align: center; margin-bottom: 2px; }
    .contact   { text-align: center; font-size: 9.5pt; margin-bottom: 7px; }
    .section-heading { font-size: 10pt; font-weight: bold; text-transform: uppercase;
                       border-bottom: 1px solid #111; margin-top: 5px; margin-bottom: 4px; padding-bottom: 1px; }
    .entry     { margin-bottom: 3px; }
    .entry-title { font-weight: bold; font-size: 10pt; }
    .entry-right { font-size: 9pt; text-align: right; white-space: nowrap; }
    ul         { padding-left: 14px; margin-top: 2px; }
    ul li      { margin-bottom: 2px; line-height: 1.24; font-size: 9.5pt; }
    .skills-row { margin-bottom: 2px; font-size: 9.5pt; line-height: 1.24; }
    .interests { margin-top: 4px; font-size: 9.5pt; }
    @page      { size: letter; margin: 0; }
    ```
    Top and bottom padding must always be equal (e.g. `0.44in X 0.44in X`).

    **1-page enforcement loop** — after each PDF generation, check page count:
    ```
    python3 -c "import subprocess; r = subprocess.run(['mdls', '-name', 'kMDItemNumberOfPages', '<path>'], capture_output=True, text=True); print(r.stdout.strip())"
    ```
    If page count > 1, apply fixes in this order until it fits (keep top = bottom at each step):
    1. Reduce line-height to 1.20 and entry margin-bottom to 2px
    2. Reduce padding to 0.38in 0.55in 0.38in 0.55in
    3. Reduce font-size to 9.5pt body / 9pt bullets
    4. Merge the two bullets of the least-critical project into one
    5. Remove the weakest bullet from the least-critical project entirely

    Regenerate and recheck after each fix. Stop as soon as page count = 1. Never go below 8.5pt font, 0.3in margins, or unequal top/bottom padding.

    - Open the PDF for the user to review: `open <path>`

13. Call `save_document` with `type: "cover_letter"`, `format: "md"`, `jobId`, and confirmed cover letter content.

14. Call `save_application` with `status: "saved"`, `jobId`, `jobTitle`, `company`, `resumePath`, `coverLetterPath`.

15. Tell the user where files were saved and offer:
    - "Run `/prep <job>` to prepare for an interview"
    - "Submit manually on NUworks at: [nuworksUrl]"
    (NUworks submission automation is not yet available)

---

## DMSB Resume Checklist

_Contact_
- Phone format: (area code) xxx-xxxx — e.g. (669) 289-5116
- Name bold, larger than contact info; LinkedIn cleanly hyperlinked

_Education_
- GPA only if 3.0+
- Dean's List / awards on their own line under degree — not inline with GPA
- Relevant coursework tailored to the specific job

_Experience_
- Present tense for current roles; past tense for all completed roles
- No bullet starts with an "-ing" verb (passive voice)
- No vague openers: never "Helped" or "Assisted" — use stronger verbs (Supported, Led, Built, Designed, Applied, etc.)
- No personal pronouns in bullets
- Company full name; city/state; month + year dates right-aligned

_Skills + Interests_
- Always include Interests — Cassia's: Tennis, Ice Hockey, Baking, Guitar, Piano
- List certifications if relevant to the role

_Formatting_
- One page only
- Margins between 0.5" and 1"
- Consistent font, size, capitalization, and punctuation
- Reverse chronological order throughout
- ATS-safe: zero letter-spacing on section headings, comma-separated skills, pipe `|` separators in contact line

---

## DMSB Cover Letter Checklist

_Format_
- 1 page, 3–4 paragraphs
- No paragraph indentation
- Same header as resume: name, email, phone (formatted), LinkedIn
- Date of submission below header
- Company full name and street address after date, before salutation
- Use hiring manager name if known; otherwise "Dear Hiring Manager"

_Opening paragraph_
- Name the specific job title and company
- Highlight alignment between student's skills/experience and the role
- Mention where the job was found (NUworks)
- Express genuine interest — avoid "thrilled", "passionate", "dream job"

_Middle paragraph(s)_
- 2–3 specific experiences or projects that match job requirements
- Concrete examples with outcomes — not resume bullet repeats
- Use keywords from the job description
- Show understanding of the company and why they should reach out
- If two paragraphs: first = technical/job-specific; second = transferable/soft skills
- Address any resume gaps the employer might notice
- End by connecting to the impact the student can bring

_Closing paragraph_
- Short and simple
- Summarize enthusiasm for role and company
- Thank employer for their time
- Express interest in discussing further
- Sign off: Sincerely, [Full Name]

---

## AI Detection Rules

Apply to both resume and cover letter:
- Banned words: "leverage", "utilize", "delve", "foster", "crucial", "vital", "robust", "innovative", "cutting-edge", "multifaceted", "seamlessly", "streamline", "furthermore", "in conclusion", "it is worth noting", "demonstrated ability to"
- Do not make every bullet the same length or grammatical structure — vary rhythm
- Do not start consecutive bullets with the same verb
- Do not end every bullet with a trailing "-ing" outcome clause (e.g. "Built X, reducing Y" / "Prepared X, standardizing Y" repeated across most bullets). This comma + gerund-clause shape is a well-known AI-detector trigger (low "burstiness"). Vary bullet endings: some flat statements, some "that" relative clauses, some infinitive ("to do X"), some colon + parallel list, some coordinated finite verbs ("...and sparked...")
- Limit em dashes to structural separators (e.g. a title/role divider like "Executive Committee — Treasurer") — do not use them for parenthetical asides or lists inside a bullet; AI detectors flag heavy em-dash use in prose
- Replace generic outcomes ("improved efficiency", "contributed to team success") with specific named results
- Use proper nouns, tool names, and real contexts — vagueness reads as AI-generated
- In cover letters: mix sentence lengths; shorter sentences read as human
- Do not over-explain — trust the reader to connect the dots
- Note: these rules reduce AI-detector-triggering patterns and human-perceived "AI tells," but no editing approach can guarantee a specific score on any AI detector (e.g. Grammarly, GPTZero) — these tools are known to be unreliable on short, structured, non-prose text like resume bullets. Set this expectation with the user rather than promising a pass.
