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

3. **Profile creation/update workflow** — triggered on first use, when profile is empty or minimal, when user says "update my profile" / "refresh profile", or when `updatedAt` is more than 30 days ago (say: "Your profile hasn't been updated since [date]. Let's make sure it reflects your latest work.").

   Run the eight phases below **in order**. Complete each phase fully — including gap review and user confirmation — before moving to the next.

   ---

   ### Phase 0 — Existing Resume

   Always start here. A resume is the fastest way to pre-populate experiences,
   projects, skills, and coursework in one step.

   > "Do you have an existing resume? Drop your PDF(s) into `data/input/resumes/`
   > and I'll parse them and use them as the starting point for your profile."

   - If yes: run the multi-resume synthesis flow (step 4). This pre-populates
     experiences, projects, skills, and coursework from the resume. Save all
     confirmed fields before proceeding.
   - If no resume: say "No problem — we'll build your profile from scratch."
     Proceed to Phase 1 for manual experience entry.

   **Style cache** — after resume synthesis (or immediately if no resume), run in parallel:
   - List all files in `data/input/resumes/` and `data/input/cover-letters/`
   - Call `parse_resume_pdf` on every file found in parallel; discard empty results
   - Analyze all parsed samples together for:
     - **Bullet style**: result-first vs. action-first, use of numbers, specificity level
     - **Sentence structure**: length, rhythm, use of dashes or semicolons
     - **Vocabulary**: preferred verbs, jargon tolerance, formality level
     - **Cover letter voice**: how enthusiasm is expressed, paragraph transitions, self-reference style
   - Summarize in 3–5 concrete style observations
   - Write `data/style-cache.json` with the observations and the list of files analyzed (paths + mtimes)
   - Tell the user: "Style analysis saved — `/apply` will use this automatically so it doesn't re-scan your files every time."
   - If no sample files found: skip and note it; `/apply` will fall back to professional co-op tone.

   Either way, proceed to Phase 1 after this step.

   ---

   ### Phase 1 — Experiences

   **If Phase 0 parsed a resume:**
   - Show the extracted experience entries and ask: "Here's what I pulled from
     your resume — does this look complete? Are there any roles missing?"
   - Allow the user to add, edit, or remove entries before the write-up step.

   **Write-up enrichment** — after the entry list is confirmed, go through each experience one at a time. For each entry, check whether it already passes the sufficiency checklist (2+ specific tasks, tool named, scale/number, outcome, stakeholders). Skip entries that already pass all five. For each entry that doesn't:

   > "Before we move on, I want to make sure your profile has enough detail for your [Title] role at [Company] so `/apply` has real material to draw from. Your resume has:
   > — [list existing bullets]
   >
   > Tell me more about what you actually did here — anything that didn't make it onto the resume is fair game. A few sentences is enough:
   > - What did you spend most of your time on day-to-day?
   > - Any tools, systems, or software you used that aren't mentioned?
   > - Any outcomes or results you remember — rough numbers are fine?
   > - Who did you work with or for?"

   After the user responds:
   - Draft 1–4 additional bullets using their exact words — no embellishment, no added specifics they didn't state
   - Show the proposed additions and ask them to confirm or correct
   - Call `save_profile` to persist the enriched entry before moving to the next
   - If the user says "skip" or "nothing to add", move on without saving

   Complete all entries before proceeding to the gap check.

   **If Phase 0 was skipped (no resume):**
   - Walk through each role conversationally:
     > "Let's add your work experience. Tell me about each role — the company,
     > your title, the dates, and what you did. Start with your most recent role."
   - Prompt for: company name, title, location, start/end dates, and 2–4 bullets.
   - Repeat until the user has no more roles to add.

   **Gap check — review every experience entry and flag:**
   - Any role missing a start or end date → "The [Title at Company] entry is missing a [start/end] date — can you fill that in?"
   - Any role with 0–1 bullets → "This role has very little detail. Can you add 1–2 bullets describing what you did and the impact?"
   - Any bullet with no measurable outcome or result → flag softly: "Consider adding a result to this bullet — e.g. what improved, by how much, or for how many people."
   - Timeline gaps of 3+ months between consecutive roles → "There's a gap between [end] and [start] — were you in school, on co-op, or doing something else I should capture?"
   - Confirm that any role without an end date is still current.

   Resolve all flagged gaps (or let the user skip) before proceeding to Phase 2.

   ---

   ### Phase 2 — Projects

   **Collect from files:**
   > "Do you have any project files — slide decks, reports, or write-ups? Drop them into `data/input/projects/` and I'll extract project entries."
   - If yes: run the project files flow (step 5). Save confirmed projects.
   - If no: offer manual entry ("Tell me about a project and I'll add it").

   **Collect from GitHub / URLs:**
   - If `profile.projectLinks` already has saved URLs, show them:
     > "I have these project links saved: [list]. Want to add, remove, or update any before I re-fetch them?"
   - If no saved links, ask:
     > "Do you have any GitHub repos or project websites? Paste URLs and I'll pull project details from each one."
   - Save the final URL list to `projectLinks` via `save_profile`, then run the GitHub/URL links flow (step 6).

   **Write-up enrichment** — after the project list is confirmed, go through each project one at a time. Check whether it already passes the sufficiency checklist (goal stated, your specific contribution, methods/approach, tools named, outcome described). Skip projects that already pass all five. For each project that doesn't:

   > "Tell me more about [Project Name] — a few sentences is enough:
   > - What problem were you solving, or what were you trying to build?
   > - What specifically did you own or build? (If a team project, what was your part?)
   > - How did you approach it — any particular method or process?
   > - What tools, languages, or software did you use?
   > - What was the result — did it work? Any metrics, user feedback, or decisions it informed?"

   After the user responds:
   - Draft 1–4 additional bullets using their exact words — no embellishment, no added specifics they didn't state
   - Show the proposed additions and ask them to confirm or correct
   - Call `save_profile` to persist the enriched entry before moving to the next
   - If the user says "skip" or "nothing to add", move on without saving

   Complete all entries before proceeding to the gap check.

   **Gap check — review every project entry and flag:**
   - Any project missing a tech stack → "What tools or technologies did you use for [project]?"
   - Any project with 0–1 bullets → "Can you add more detail — what did you build and what was the outcome?"
   - Any project missing a start date → "When did you work on [project]?"
   - Any experience bullet that references a specific deliverable or tool that could be its own project → "Your [role] bullet mentions [X] — would that make a good standalone project entry?"

   Resolve all flagged gaps (or let the user skip) before proceeding to Phase 3.

   ---

   ### Phase 3 — Coursework

   **Collect from transcript:**
   > "Do you have a transcript PDF? Drop it into `data/input/transcripts/` and I'll pull your full course list automatically."
   - If yes: run the transcript flow (step 4b). Save confirmed courses.
   - If no: ask the user to list courses manually.

   **Collect from syllabi (optional depth):**
   > "Do you have syllabi for any of your courses? Drop them into `data/input/courses/` and I'll extract topics and tools from each one — this helps surface more specific skills."
   - If yes: run the course files flow (step 5b). Merge enriched course entries and surface any new skills found.
   - If no: continue to gap check.

   **Gap check — review coursework and flag:**
   - Courses that are bare names with no topic detail → "These [N] courses have no topic detail: [list]. Drop syllabi into `data/input/courses/` to enrich them, or tell me what topics they covered."
   - Ask: "Are there any courses currently in progress you'd like to add?"
   - Any course referenced in an experience or project bullet that isn't in the coursework list → "Your [experience/project] mentions [X] — should that be in your coursework?"

   Resolve all flagged gaps (or let the user skip) before proceeding to Phase 4.

   ---

   ### Phase 4 — Skills (automated)

   Run the skill suggestion flow (step 9) automatically — no manual input needed at this stage.
   - Extract candidate skills from all experiences, projects, and coursework gathered in Phases 1–3.
   - Apply the citation guardrail: every suggestion must trace to a specific bullet, tech stack entry, or course description.
   - Present suggestions grouped by category with inline citations.
   - Ask: "Want me to add all of these, or select specific ones?"
   - After approval, call `save_profile` with the merged skills array.

   ---

   ### Phase 5 — Contact & Credentials

   Collect three fields that don't belong in experiences, projects, or skills but appear on every resume.

   **Phone number:**
   > "What's the best phone number to put on your resume?"
   - Save to `phone` via `save_profile`. If already set, show it and ask: "Still correct?"

   **Awards & honors:**
   > "Do you have any awards or honors to add — Dean's List, scholarships, competition wins, or recognition from a professor or employer?"
   - If awards are already saved, show them first and ask: "Anything to add or remove?"
   - Collect as a flat list of strings (e.g., "Dean's List — Northeastern, Fall 2024", "Moonshot Award — Project Invent, May 2024").
   - Save to `awards` via `save_profile`.

   **Certifications:**
   > "Any certifications or online courses to list? (e.g., Coursera, Google, LinkedIn Learning, AWS)"
   - Pre-suggest any Coursera courses found in resume text during Phase 0, formatted as "Course Name — Platform (Year if known)".
   - If certifications are already saved, show them first and ask: "Anything to add or remove?"
   - Save to `certifications` via `save_profile`.

   Resolve all items (or let the user skip each) before proceeding to Phase 6.

   ---

   ### Phase 6 — Profile Gap Analysis

   Review the complete profile as a hiring manager or recruiter would. Run through each checklist area below, flag every issue found, and present them grouped by severity before asking the user to address them.

   **Severity levels:**
   - 🔴 **Critical** — likely to cause a recruiter to skip the profile (missing contact info, no bullets on a recent role, unexplained multi-month gap)
   - 🟡 **Improve** — weakens the profile but won't disqualify (vague bullets, no metrics, inconsistent formatting)
   - 🔵 **Consider** — nice to have (summary statement, certifications, languages)

   **Checklist:**

   _Impact & quantification_
   - Any bullet with no measurable outcome, metric, or scale → 🟡 "This bullet describes what you did but not the result — add a number, percentage, or scope (e.g. 'for 80+ users', 'reducing time by 40%')."
   - Any role or project with only 1 bullet → 🟡 Prompt to add detail.
   - Any role at a current or recent employer (within 1 year) with fewer than 3 bullets → 🔴 Flag as thin for the most prominent experience.

   _Contact & links_
   - `phone` is empty → 🔴 "Add your phone number — it goes on every resume."
   - `linkedinUrl` is empty → 🔴 "Add your LinkedIn URL — recruiters almost always check it."
   - `websiteUrl` is empty and no portfolio in `projectLinks` → 🟡 "Consider adding a portfolio or personal site link."
   - GPA is missing → 🟡 "Add your GPA if it's 3.5+ — it's worth listing as a student."

   _Consistency & formatting_
   - Date formats are inconsistent across entries (e.g. "Jan 2025" vs "January 2025" vs "01/2025") → 🟡 Flag and suggest a uniform format.
   - Bullets that don't start with a strong past-tense action verb → 🟡 Flag specific bullets and suggest rewrites.
   - Any experience or project entry missing a location → 🔵 Flag.

   _Narrative & completeness_
   - Timeline gaps of 3+ months between experiences with no explanation → 🔴 "There's an unexplained gap between [date] and [date] — add a role, coursework note, or brief explanation."
   - Skills list has 20+ items with no grouping → 🟡 "You have [N] skills listed. On a resume these should be grouped by category (e.g. Technical, Business, Design) — want me to suggest groupings?"
   - No summary/objective statement → 🔵 "Some recruiters expect a 2-line summary at the top of a resume. Want me to draft one based on your profile?"
   - Interests section is empty → 🔵 "Interests humanize your profile and can be conversation starters — consider adding a few."

   _Section completeness_
   - No projects listed despite having work experience → 🟡 "Recruiters for business/PM roles expect to see projects — add at least 2–3."
   - No coursework listed for a student profile → 🟡 "Relevant coursework signals academic depth — add your key courses."
   - Any field in Basic Info (major, graduation year, co-op cycle) is missing → 🔴 Flag.

   **Presentation format:**
   ```
   Profile Gap Analysis
   ────────────────────
   🔴 Critical (2)
   • LinkedIn URL is missing — recruiters almost always check it.
   • Your Keolis role (most recent) only has 1 bullet — add at least 2 more.

   🟡 Improve (4)
   • 3 bullets have no measurable outcome — [list them]
   • Skills list has 45 items with no grouping — consider categorizing.
   ...

   🔵 Consider (1)
   • No summary statement — want me to draft one?
   ```

   After presenting, ask: "Want to fix any of these now, or save the profile as-is?"
   - Address fixes conversationally, then call `save_profile` after each confirmed change.
   - If the user skips, proceed to Phase 7.

   ---

   ### Phase 7 — Job Preferences

   Collect targeting fields used by `/scan` and `/jobs` to match and rank postings. These are not shown on the resume — they guide the search.

   **Target roles:**
   > "What types of roles are you looking for? List as many as apply — e.g. 'Finance analyst', 'Product Manager co-op', 'Data analyst', 'Strategy & operations'."
   - If `targetRoles` already has entries, show them first: "Here's what I have: [list]. Want to update?"
   - Save to `targetRoles` via `save_profile`.

   **Preferred industries:**
   > "Any preferred industries or sectors? e.g. tech, finance, consulting, healthcare, consumer goods, logistics."
   - If already set, show and confirm.
   - Save to `targetIndustries` via `save_profile`.

   **Preferred locations:**
   > "Location preferences for your co-op? e.g. Boston, New York, remote, open to anything."
   - If already set, show and confirm.
   - Save to `targetLocations` via `save_profile`.

   Allow the user to skip any field. After saving, proceed to the final step.

   ---

   **Final step:** Show the completed profile in full and ask:
   > "Does everything look right? You can correct any field before we finish."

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
     - **If the URL is a GitHub repo URL** (matches `github.com/OWNER/REPO`):
       - Extract `OWNER/REPO` from the URL path
       - Run via Bash: `gh repo view OWNER/REPO --json name,description,primaryLanguage,languages,createdAt,updatedAt,repositoryTopics`
       - Run via Bash: `gh api repos/OWNER/REPO/readme --jq '.content' | base64 -d` to get the README (suppress errors — repo may have no README)
       - If no README, fall back to listing top-level files via `gh api repos/OWNER/REPO/git/trees/HEAD --jq '.tree[].path'` and reading any PM docs or key source files that describe the project
       - From the combined metadata + README (or file structure), extract:
         - **name** — repo name (humanized: `co-op-search` → "Co-op Search")
         - **tech stack** — `languages` keys + any tools/frameworks mentioned in the README
         - **description** — repo description field, supplemented by README intro paragraph
         - **bullets** — 2–4 accomplishments or features pulled from README (what it does, key technical decisions, scale/impact if mentioned)
         - **dates** — `createdAt` / `updatedAt` as approximate start/end
     - **If the URL is any other URL** (personal site, project website, deployed app):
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
