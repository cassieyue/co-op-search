# /profile — View and edit student profile

Display the current profile and accept updates conversationally.

## Steps

1. Call `get_profile`.

2. Display all fields in a readable format grouped by section:
   - **Basic info:** name, email, major, graduation year, co-op cycle, GPA
   - **Skills:** comma-separated list
   - **Experiences:** each role with title, company, dates, bullets
   - **Projects:** each project with name, tech stack, bullets
   - **Coursework:** list of course names
   - **Interests:** comma-separated list
   - **Links:** LinkedIn, website
   - **Project links:** list of saved GitHub/website URLs (if any)

3. **On first use or when triggered for an update** (profile is empty, minimal, or user says "update my profile", "refresh profile", etc.). Also trigger this guided flow if `updatedAt` is more than 30 days ago — say: "Your profile hasn't been updated since [date]. Let's make sure it reflects your latest work."

   a. **Ask about transcript:**
      > "Do you have a transcript PDF? Drop it into `data/input/transcripts/` and I'll pull your full course list from it automatically."
      - Wait for the user to confirm the file is in the folder, then run the transcript flow (step 4b).
      - If they have no transcript, skip to step 3a2.

   a2. **Ask about resumes:**
      > "Do you have any resume PDFs? Drop them into `data/input/resumes/` and let me know when they're there — I'll parse all of them and synthesize the most complete version of your profile."
      - Wait for the user to confirm files are in the folder, then run the multi-resume synthesis flow (step 4).
      - If they have no PDFs, proceed to ask about projects.

   b. **Ask about project work:**
      > "Do you have any project files — slide decks, reports, or write-ups from class or work projects? Drop them into `data/input/projects/` and I'll extract project entries from each one."
      - Wait for the user to confirm files are in the folder, then run the project files flow (step 5).
      - If they have no files, offer to add projects manually ("Tell me about a project and I'll add it").

   b2. **Ask about course syllabi:**
      > "Do you have any course syllabi? Drop them into `data/input/courses/` and I'll extract course names, topics, and tools to update your coursework list and suggest new skills."
      - Wait for the user to confirm files are in the folder, then run the course files flow (step 5b).
      - If they have no syllabi, offer to add courses manually ("Tell me the course name and topics and I'll add it").

   c. **Ask about GitHub repos and project websites:**
      - If `profile.projectLinks` already has saved URLs, display them first:
        > "I have these project links saved:
        >   1. [label] — [url]
        >   2. ...
        > Do you want to add, remove, or update any before I re-fetch them? Or just press Enter to continue."
      - If no saved links, ask:
        > "Do you have any GitHub repos or project websites you'd like me to read? Paste any URLs (one per line) and I'll pull project details from each one."
      - Accept additions, removals, or updates from the user. Save the final URL list to `projectLinks` via `save_profile` before fetching.
      - Then run the GitHub/URL links flow (step 6).
      - If the user has no URLs, skip to step 3d.

   d. **Suggest skills from profile data:**
      - Run the skill suggestion flow (step 9) automatically after all sources are processed.
      - Present suggested skills and ask the user to approve before saving.

   e. After all sources are processed (or skipped), show the full synthesized profile and ask:
      > "Does everything look right? You can correct any field before I save."

4b. **Transcript flow:** If the user says "use my transcript", "parse my transcript", or similar — or triggered from step 3a:
   - List all `.pdf` files in `data/input/transcripts/`
   - Call `parse_resume_pdf` on the most recent one (transcripts supersede each other; if multiple, use the one with the latest filename or ask the user which to use)
   - From the raw text, extract the course table — scan for rows containing course code, course name, credits, and grade. Ignore administrative headers, GPA summaries, transfer credit blocks, and in-progress/withdrawn entries.
   - For each completed course row, format as: `"Course Name (DEPT 1234)"` — include the course code so future syllabi can be matched by code
   - De-duplicate against existing `profile.coursework` entries (match by course name or code)
   - Present extracted courses grouped as new vs. already in profile:
     ```
     New courses found (12):
     • FINA 2201 — Corporate Finance
     • MKTG 3150 — Brand Management
     • ...
     Already in profile (skipped):
     • Financial Accounting and Reporting — matched by name
     ```
   - After confirmation, call `save_profile` with the merged `coursework` array
   - Then say: "I've added your courses from the transcript. Drop syllabi into `data/input/courses/` for any courses you want me to extract detailed topics and skills from."

4. **Multi-resume synthesis flow:** If the user says "use all my resumes", "use all files", or similar — or triggered from step 3a:
   - List all `.pdf` files in `data/input/resumes/`
   - Call `parse_resume_pdf` on all of them in parallel
   - Discard any that return empty `rawText`
   - Synthesize the most complete version of each field across all parsed resumes:
     - For scalar fields (name, GPA, etc.) prefer the most recent version
     - For arrays (skills, coursework, interests) take the union across all versions
     - For experiences and projects, include all unique entries ordered by date descending
     - Omit entries that only appeared in early drafts if they were clearly dropped from later versions
   - Present the synthesized profile for review before saving
   - After confirmation, call `save_profile` with the approved fields

5. **Project files flow:** If the user says "use my project files", "review my projects", "update projects from files", or similar — or triggered from step 3b:
   - List all `.pdf` files in `data/input/projects/`
   - Call `parse_resume_pdf` on all of them in parallel
   - Discard any that return empty `rawText`
   - For each file, extract: project name, role, location, dates, and 2–4 bullet points describing what was done and the outcome
   - De-duplicate against existing profile projects (match by name similarity)
   - Present the extracted projects grouped by new vs. already in profile
   - After confirmation, call `save_profile` with the merged projects array (existing + new, ordered by date descending)

5b. **Course files flow:** If the user says "use my syllabi", "parse my course files", "update coursework from syllabi", or similar — or triggered from step 3b2:
   - List all `.pdf` files in `data/input/courses/`
   - Call `parse_resume_pdf` on all of them in parallel
   - Discard any that return empty `rawText`
   - For each file, extract only the following — ignore grading policies, schedules, office hours, and administrative content:
     - **Course name and number**
     - **Course description** (1–2 sentence summary)
     - **Key topics** (from weekly schedule, modules, or learning outcomes — pull the substantive subject matter)
     - **Tools and software** explicitly mentioned (e.g., Python, Excel, Figma, Tableau, R)
     - **Skills demonstrated** — infer only from topics and tools listed in the syllabus, not from the course title alone; apply the same citation guardrail as step 9 (every skill must be traceable to a specific syllabus section)
   - Format each course as: `"Course Name (Topic 1, Topic 2, Tool 1)"` — matching the existing coursework style in the profile
   - De-duplicate against existing `profile.coursework` entries (match by course name similarity)
   - Present extracted courses grouped as new vs. already in profile:
     ```
     New courses found:
     • MKTG 3150 — Brand Management (brand equity, positioning, consumer behavior)
     Already in profile (skipped):
     • Financial Accounting and Reporting — matched by name
     ```
   - After confirmation, call `save_profile` with:
     - The merged `coursework` array (existing + new, formatted consistently)
     - Any new skills surfaced from the syllabi (present these separately using the skill suggestion format from step 9, with citations pointing to the specific syllabus section)

6. **GitHub/URL links flow:** If the user provides GitHub or website URLs — or triggered from step 3c:
   - For each URL in `profile.projectLinks` (or URLs just provided by the user):
     - Fetch the page using WebFetch
     - Extract: project name, description, tech stack, key accomplishments or features, dates if visible
     - Map to a `Project` entry with `id`, `name`, `description`, `techStack`, `bullets`, and `url` set to the source URL
   - De-duplicate extracted projects against existing profile projects (match by name similarity)
   - Present new and updated projects grouped clearly:
     ```
     New projects found:
     • MapMyDays (github.com/...) — React Native travel app, 3 bullets
     Already in profile (skipped):
     • EcoSip — matched by name
     ```
   - After confirmation, call `save_profile` with the merged projects array

7. **Single PDF flow:** If the user provides a file path ending in `.pdf`:
   - Call `parse_resume_pdf` with the path
   - If `error` is returned, ask the user to paste their resume text directly
   - If successful, show `suggestedProfile` fields and the `rawText` summary
   - Ask: "Should I update your profile with these details? You can correct anything before I save."
   - After confirmation, call `save_profile` with the approved fields

8. **Manual update flow:** Accept field updates conversationally.
   - "Add Python and SQL to my skills" → update `skills` array
   - "I worked at Keolis from Jan 2025 to May 2025 as a Digital Solutions Co-op" → add an Experience entry
   - After each confirmed change, call `save_profile` with the updated fields

9. **Skill suggestion flow:** Triggered when the user says "suggest skills", "what skills should I add", "generate skills from my profile", or automatically from step 3d.

   **Algorithm — extract candidate skills from three sources:**
   - **Experiences:** For each role, read every bullet. Extract skills explicitly demonstrated (tools used, methods applied, outcomes achieved). Do not infer from job title alone.
   - **Projects:** For each project, read the bullets and `techStack` array. Extract skills explicitly mentioned or demonstrated.
   - **Coursework:** For each course, extract the skills taught based on the course description (e.g., "Financial Management (DCF, NPV Modeling)" → Financial Modeling, DCF, NPV).

   **Guardrail — citation required:**
   Every suggested skill must have a citation: a specific bullet, `techStack` entry, or course description from the profile that directly demonstrates it. The citation must be a verbatim quote or paraphrase of actual profile text — not an inference from a job title, company name, or vague association.

   Reject a skill if:
   - The only support is the job title or company name (e.g., do not suggest "Leadership" just because someone held a "Manager" title with no supporting bullet).
   - The connection requires assuming knowledge not shown in the profile (e.g., do not suggest "Java" because someone worked at a tech company).
   - The skill is already in `profile.skills`.

   **Presentation format:**
   Group by category (Finance & Analysis, Strategy, Research & UX, Data & Technical, Leadership). For each suggestion show the skill name and its citation inline:

   ```
   Finance & Analysis
   • Financial Modeling (DCF, NPV) — [Coursework] "Financial Management (DCF, NPV Modeling)"
   • Ratio Analysis — [Project: Apple vs. Microsoft] "all five ratio categories: profitability, turnover, liquidity, solvency, and market ratios"

   Strategy
   • Go-to-Market Strategy — [Project: Bandit] "Developed go-to-market strategy targeting 2–2.5M US premium runners"
   ```

   After presenting, ask:
   > "Want me to add all of these, or select specific ones?"

   Accept: "add all", "add 1, 3, 5", "skip Finance ones", or explicit skill names. Then call `save_profile` with the merged skills array (existing + approved suggestions).

10. Confirm each save: "Profile updated." Show the changed fields.
