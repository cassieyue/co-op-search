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

3b. **Content sufficiency check** — before writing anything:
   - Extract the top 5–8 requirements from the job description (must-haves, not nice-to-haves)
   - Map each requirement to the best matching profile entry: experience, project, or course
   - Label each match: **Primary** (strong, direct match), **Supporting** (partial match), or **Gap** (no profile evidence)
   - For each **Primary** match: does the profile entry have 2+ bullets with specific tools, metrics, or named outcomes?
   - If a Primary match is thin (0–1 bullets, or bullets are too vague to tailor from): **stop and ask the user before generating**:
     > "Your [role/project] is the strongest match for '[JD requirement]' but the profile doesn't give me enough to work with. Can you share 2–3 specific things you did — tools used, decisions made, results seen? I'll use your words directly."
   - Wait for the user's response and incorporate it before proceeding. Do not proceed with fabricated content.
   - For any **Gap**: note it in the step 10 review summary — do not invent coverage.
   - Show the user a quick mapping table before proceeding:
     ```
     JD requirement         → Profile match            Strength
     ─────────────────────────────────────────────────────────
     [requirement]          → [experience/project]     Primary / Supporting / Gap
     ```

4. **Read style samples** — before writing anything, run in parallel:
   - List all files in `data/input/resumes/` and `data/input/cover-letters/`
   - Call `parse_resume_pdf` on every file found simultaneously; discard empty results
   - Analyze all samples together for:
     - **Bullet style**: result-first vs. action-first, use of numbers, specificity level
     - **Sentence structure**: length, rhythm, use of dashes or semicolons
     - **Vocabulary**: preferred verbs, jargon tolerance, formality level
     - **Cover letter voice**: how enthusiasm is expressed, paragraph transitions, self-reference style
   - Summarize in 3–5 concrete style observations to carry through both documents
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
   - Profile consistency: every claim in the resume must trace to a profile experience, project, skill, or course — no invented outcomes or inflated metrics
   - Voice consistency: both documents match the style observations from step 4
   - Business framing: no CS/engineering jargon; technical work described in business terms
   - DMSB checklist compliance (resume and cover letter)
   - Cross-document consistency: same top 2–3 experiences emphasized in both; no contradictions; cover letter reframes rather than repeats

   For each issue found, apply the fix directly. Track changes.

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
    • Gap: [JD requirement] — no profile evidence; add via /profile if applicable
    ```

11. Allow edits on either document conversationally. Re-run the review checklist silently after each round of edits. Iterate until the user confirms both.

12. Call `save_document` with `type: "resume"`, `format: "md"`, `jobId`, and confirmed resume content.

    Then generate a PDF using headless Chrome:
    - Write a styled, ATS-safe HTML version to `data/documents/<jobId>-resume.html`
    - Run: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-sandbox --print-to-pdf="data/documents/<jobId>-resume.pdf" --no-pdf-header-footer --run-all-compositor-stages-before-draw --virtual-time-budget=5000 "file://<absolute-html-path>"`
    - Verify 1 page; if not, tighten font size or spacing and regenerate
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
- Replace generic outcomes ("improved efficiency", "contributed to team success") with specific named results
- Use proper nouns, tool names, and real contexts — vagueness reads as AI-generated
- In cover letters: mix sentence lengths; shorter sentences read as human
- Do not over-explain — trust the reader to connect the dots
