# /apply [job number or title] — Resume + cover letter workflow

Generate a tailored resume and cover letter for a specific job, then save them.

## Steps

1. Resolve the job: look it up from the cached job list by the number or title the user provided.
   Call `get_jobs` if needed. Confirm the job with the user before proceeding.

2. Call `get_profile`.

3. **Sparse profile handling:** If `experiences` is empty:
   - Tell the user: "Your profile has no work experience entries. I'll generate your resume from your coursework and projects, but you should add any internships, part-time jobs, or research roles via `/profile` for stronger applications."
   - Use `coursework` and `projects` as the primary content for the experience section.

4. Generate a fully tailored resume in your context:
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

5. Present the resume to the user. Allow edits via conversation ("Change the second bullet in the Keolis section to..."). Iterate until the user confirms.

6. Call `save_document` with `type: "resume"`, `format: "md"`, and the confirmed content.

   Then generate a PDF using headless Chrome:
   - Write a styled HTML version to `data/documents/<jobId>-resume.html`
   - Run: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-sandbox --print-to-pdf="data/documents/<jobId>-resume.pdf" --no-pdf-header-footer --run-all-compositor-stages-before-draw --virtual-time-budget=5000 "file://<absolute-path-to-html>"`
   - Verify it is 1 page; if not, tighten font size or spacing and regenerate
   - Open the PDF for the user to review with `open <path>`

7. Generate a cover letter:
   - Opening: specific enthusiasm for the company and role (not generic)
   - Body: 2–3 paragraphs connecting the student's strongest relevant experiences to the job requirements
   - Closing: confident call to action
   - Tone: professional but not stiff; matches co-op context

8. Present the cover letter. Allow edits. Iterate until confirmed.

9. Call `save_document` with `type: "cover_letter"`, `format: "md"`.

10. Call `save_application` with `status: "saved"`, `jobId`, `jobTitle`, `company`, `resumePath`, `coverLetterPath`.

11. Tell the user where the files were saved and offer:
    - "Run `/prep <job>` to prepare for an interview"
    - "Submit manually on NUworks at: [nuworksUrl]"
    (NUworks submission automation is Phase 1b — not yet available)
