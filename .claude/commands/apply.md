# /apply [job number or title] — Resume + cover letter workflow

Generate a tailored resume and cover letter for a specific job, then save them.

## Steps

1. Resolve the job: look it up from the cached job list by the number or title the user provided.
   Call `get_jobs` if needed. Confirm the job with the user before proceeding.

2. Call `get_profile`.

3. **Sparse profile handling:** If `experiences` is empty:
   - Tell the user: "Your profile has no work experience entries. I'll generate your resume from your coursework and projects, but you should add any internships, part-time jobs, or research roles via `/profile` for stronger applications."
   - Use `coursework` and `projects` as the primary content for the experience section.

4. **Establish voice, tone, and style before writing anything** — these rules apply to both the resume and the cover letter:

   **Adapt style to the student's background**
   - Read `profile.major` and `profile.targetRoles` to determine the right register
   - For a business/finance/consulting student: describe work in business terms — outcomes, process improvements, efficiency gains, stakeholder impact — not technical implementation details
   - When applying to a technical or AI role: lead with business impact, include just enough technical specificity to show credibility, avoid CS/engineering jargon when a plain business term works equally well (e.g. "automated document processing" not "implemented a parallelized async pipeline")
   - When applying to a finance or consulting role: frame everything around analysis, decisions made, and measurable results
   - The resume should reflect who the student is — a business student who can work with AI — not a software engineer who happens to study business

   **Write to pass AI detection — sound like a real person**
   - Use specific proper nouns, system names, and real outcomes — vagueness is an AI tell
   - Vary sentence length and structure — do not make every bullet perfectly parallel
   - Avoid AI-associated filler words: "leverage", "utilize", "delve", "foster", "crucial", "vital", "robust", "innovative", "cutting-edge", "multifaceted", "it is worth noting", "furthermore", "in conclusion", "seamlessly", "streamline" (unless quoting a job description keyword)
   - Do not start multiple consecutive bullets with the same verb
   - Use concrete numbers, named tools, and specific contexts — generic descriptions ("improved efficiency", "contributed to team success") flag as AI-written
   - In cover letters: natural phrasing and occasional shorter sentences read as human; perfect formal prose reads as AI
   - Do not over-explain or over-qualify — a human writer trusts the reader to make connections

6. Generate a fully tailored resume in your context:
   - Highlight skills and experiences that match the job description
   - Reorder bullet points so the most relevant ones come first
   - Use the job's required skills as a checklist — make sure the resume addresses each one where the student has evidence
   - Format as clean Markdown

   **DMSB Resume Checklist — apply every time:**

   _Contact_
   - Phone format: (area code) xxx-xxxx — e.g. (669) 289-5116, not 669-289-5116
   - Name bold, larger than contact info; LinkedIn cleanly hyperlinked

   _Education_
   - GPA only if 3.0+
   - Dean's List / awards on their own line under the degree — not inline with GPA
   - Relevant coursework listed and tailored to the specific job

   _Experience_
   - Present tense for current roles; past tense for all completed roles
   - No bullet point starts with an "-ing" verb (passive voice)
   - No vague openers: never start a bullet with "Helped" or "Assisted" — use stronger verbs (Supported, Led, Built, Designed, Applied, etc.)
   - No personal pronouns in bullets
   - Company full name; city/state location; month + year dates right-aligned

   _Skills + Interests_
   - Always include Interests — Cassia's: Tennis, Ice Hockey, Baking, Guitar, Piano
   - List certifications if relevant to the role

   _Formatting_
   - One page only — no blank second page
   - Margins between 0.5" and 1"
   - Consistent font, size, capitalization, and punctuation throughout
   - Reverse chronological order in every section
   - ATS-safe: zero letter-spacing on section headings, comma-separated skills, pipe `|` separators in contact line

7. Present the resume to the user. Allow edits via conversation ("Change the second bullet in the Keolis section to..."). Iterate until the user confirms.

8. Call `save_document` with `type: "resume"`, `format: "md"`, and the confirmed content.

   Then generate a PDF using headless Chrome:
   - Write a styled HTML version to `data/documents/<jobId>-resume.html`
   - Run: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-sandbox --print-to-pdf="data/documents/<jobId>-resume.pdf" --no-pdf-header-footer --run-all-compositor-stages-before-draw --virtual-time-budget=5000 "file://<absolute-path-to-html>"`
   - Verify it is 1 page; if not, tighten font size or spacing and regenerate
   - Open the PDF for the user to review with `open <path>`

9. **Read writing style samples before drafting the cover letter:**
   - List all files in `data/input/cover-letters/` and `data/input/resumes/` in parallel
   - Call `parse_resume_pdf` on every file found in both folders simultaneously
   - Discard any that return empty `rawText`
   - Analyze all samples together for voice and style patterns:
     - **Bullet style**: how achievements are framed (result-first vs. action-first, use of numbers, level of specificity)
     - **Sentence structure**: length, rhythm, use of dashes or semicolons, clause complexity
     - **Vocabulary**: preferred verbs, whether jargon is embraced or avoided, tone (formal vs. direct)
     - **Cover letter voice**: how enthusiasm is expressed, how transitions work between paragraphs, how the student refers to themselves
   - Summarize the style in 3–5 concrete observations (e.g. "Leads bullets with action verb then quantified result", "Uses em-dashes for contrast clauses", "Direct and confident — no hedging language")
   - Apply that voice consistently to both the resume bullets and the cover letter draft
   - If no samples exist in either folder, proceed with a professional co-op tone and note: "No writing samples found in `data/input/resumes/` or `data/input/cover-letters/` — drop past resumes and cover letters there so future drafts match your voice."

10. Generate a cover letter following the DMSB Cover Letter Checklist:

   **Format**
   - 1 page, 3–4 paragraphs, size 11–12 font
   - No paragraph indentation
   - Same header as the resume: name, email, phone (formatted as (area code) xxx-xxxx), LinkedIn
   - Add the date of submission below the header
   - Include the company's full name and street address after the date, before the salutation
   - Use the hiring manager's name if available; otherwise "Dear Hiring Manager"

   **Opening paragraph**
   - Name the specific job title and company being applied to
   - Introduce the student by highlighting how their skills and experience align with the role
   - Include where they learned of the job (NUworks)
   - Express genuine interest in the job, company, and industry
   - Avoid overly enthusiastic language ("thrilled", "passionate", "dream job")

   **Middle paragraph(s) — 1 or 2 paragraphs**
   - Highlight 2–3 specific experiences or projects that directly match the job requirements
   - Provide concrete examples with outcomes — do not just repeat resume bullets
   - Use keywords from the job description
   - Demonstrate understanding of the company and why they should reach out
   - If two paragraphs: first covers technical/job-specific skills; second covers soft/transferable skills
   - Address any resume gaps or questions the employer might have
   - End by tying back to the impact the student can bring to the role

   **Closing paragraph**
   - Keep it short and simple
   - Summarize enthusiasm for the role and company
   - Thank the employer for their time and consideration
   - Express eagerness to discuss qualifications in an interview
   - Sign off: Sincerely, [Full Name]

   **General**
   - Tailor every cover letter to the specific job, company, and industry — research the company's values, mission, and recent achievements
   - Do not be generic — show you know what the company does and why this role specifically
   - Tone: professional but not stiff; matches co-op context

11. Present the cover letter. Allow edits. Iterate until confirmed.

12. Call `save_document` with `type: "cover_letter"`, `format: "md"`.

13. Call `save_application` with `status: "saved"`, `jobId`, `jobTitle`, `company`, `resumePath`, `coverLetterPath`.

14. Tell the user where the files were saved and offer:
    - "Run `/prep <job>` to prepare for an interview"
    - "Submit manually on NUworks at: [nuworksUrl]"
    (NUworks submission automation is Phase 1b — not yet available)
