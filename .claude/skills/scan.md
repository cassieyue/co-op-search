# /scan — Fetch and rank NUworks jobs

Fetch fresh job listings from the NUworks API and present a ranked list matched to the student's profile.

## Steps

1. Call `check_session`.
   - If `valid: false`, tell the user:
     > "Your NUworks credentials are missing or expired. To refresh:
     > 1. Log into NUworks at https://northeastern-csm.symplicity.com/students/
     > 2. Open DevTools (F12) → Network tab → filter by XHR/Fetch
     > 3. Trigger a job search on the page
     > 4. Find the request to `/api/v2/jobs?...` → right-click → Copy as cURL
     > 5. Paste the cURL here"
   - When the user pastes the cURL, call `import_credentials` with it.
   - If `import_credentials` returns `success: false`, show the error and ask them to try again.

2. Call `search_jobs` (no params — defaults to all co-op jobs, newest first).
   - If result contains `error: "credentials_expired"`, repeat step 1 to get fresh credentials, then retry.
   - If result contains any other error, show it to the user and stop.

3. Call `get_profile`.

4. Score every job against the profile in your context window. Score 0–100 across:
   - Major alignment (does the role fit the student's field?)
   - Skills overlap (how many listed skills match job requirements and description?)
   - Experience relevance (do past roles/projects relate to the job?)
   - Coursework relevance (do courses signal relevant knowledge?)

   For each job, produce:
   - `score`: 0–100
   - `reasons`: top 3 specific reasons (e.g. "Your Python and pandas skills match the data analysis requirements")

5. Sort jobs descending by score. Present the top 20 as a ranked list:
   ```
   #1 [Score: 87] Software Engineer Co-op — Acme Corp (deadline: Jun 15)
      • Your Python and data pipeline experience aligns with the role requirements
      • CS major matches the listed degree preference
      • Your ML coursework is directly relevant
   ```
   Include location, pay range, and qualified status if present in the job data.

6. After presenting the list, offer: "Type `/apply <job number>` to start the application workflow, or ask me about any job."

## Sparse profile handling
If the profile has 0 experiences and fewer than 3 skills, note: "Your profile is sparse — match scores may not be accurate. Run `/profile` to add your experiences, skills, and coursework."
