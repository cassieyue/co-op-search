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

3. On first use (profile is empty or minimal), show this notice:
   > "A complete profile gives you better job matches and stronger AI-generated resumes. You can drop resume PDFs into `data/input/` and I'll synthesize from all of them, or provide a single file path, or fill in details manually."

4. **Multi-resume synthesis flow:** If the user says "use all my resumes", "use all files", or similar:
   - List all `.pdf` files in `data/input/`
   - Call `parse_resume_pdf` on all of them in parallel
   - Discard any that return empty `rawText`
   - Synthesize the most complete version of each field across all parsed resumes:
     - For scalar fields (name, GPA, etc.) prefer the most recent version
     - For arrays (skills, coursework, interests) take the union across all versions
     - For experiences and projects, include all unique entries ordered by date descending
     - Omit entries that only appeared in early drafts if they were clearly dropped from later versions
   - Present the synthesized profile for review before saving
   - After confirmation, call `save_profile` with the approved fields

5. **Single PDF flow:** If the user provides a file path ending in `.pdf`:
   - Call `parse_resume_pdf` with the path
   - If `error` is returned, ask the user to paste their resume text directly
   - If successful, show `suggestedProfile` fields and the `rawText` summary
   - Ask: "Should I update your profile with these details? You can correct anything before I save."
   - After confirmation, call `save_profile` with the approved fields

6. **Manual update flow:** Accept field updates conversationally.
   - "Add Python and SQL to my skills" → update `skills` array
   - "I worked at Keolis from Jan 2025 to May 2025 as a Digital Solutions Co-op" → add an Experience entry
   - After each confirmed change, call `save_profile` with the updated fields

7. Confirm each save: "Profile updated." Show the changed fields.
