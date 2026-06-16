# /scan — Fetch and rank NUworks jobs

Fetch fresh job listings from the NUworks API and present a ranked list matched to the student's profile.

## Steps

1. Call `check_session`.
   - If `valid: false`, tell the user:
     > "Your NUworks credentials are missing or expired — opening a browser window for you to log in."
   - Call `login_nuworks`. This opens a browser; the user logs in normally and the credentials are captured automatically.
   - If `login_nuworks` returns `success: false`, show the error and suggest running `/login` directly to retry.

2. Call `search_jobs` (no params — defaults to all co-op jobs, newest first).
   - If result contains `error: "credentials_expired"`, repeat step 1 to get fresh credentials, then retry.
   - If result contains any other error, show it to the user and stop.

3. Call `get_profile`.
   - Check `profile.updatedAt`. If it is empty or more than 30 days before today, show this notice before continuing:
     > "Heads up — your profile was last updated on [date] ([N] days ago). Run `/profile` to add recent experiences and projects so your match scores stay accurate."

4. Partition the jobs returned by `search_jobs` into two groups:
   - **Already scored**: jobs where `matchScore` is set (non-null). Use their existing score and reasons as-is.
   - **Unscored**: jobs where `matchScore` is absent or null. Score these 0–100 across:
     - Major alignment (does the role fit the student's field?)
     - Skills overlap (how many listed skills match job requirements and description?)
     - Experience relevance (do past roles/projects relate to the job?)
     - Coursework relevance (do courses signal relevant knowledge?)

   For each unscored job, produce:
   - `score`: 0–100
   - `reasons`: top 3 specific reasons (e.g. "Your Python and pandas skills match the data analysis requirements")

5. If there are any newly scored jobs, call `save_job_scores` with only those `{ jobId, score, reasons }` entries. Skip this call if all jobs were already scored.

6. Sort jobs descending by score. Present the top 20 as a ranked list:
   ```
   #1 [Score: 87] Software Engineer Co-op — Acme Corp (deadline: Jun 15)
      • Your Python and data pipeline experience aligns with the role requirements
      • CS major matches the listed degree preference
      • Your ML coursework is directly relevant
   ```
   Include location, pay range, and qualified status if present in the job data.

7. After presenting the list, offer: "Type `/apply <job number>` to start the application workflow, or ask me about any job."

## Sparse profile handling
If the profile has 0 experiences and fewer than 3 skills, note: "Your profile is sparse — match scores may not be accurate. Run `/profile` to add your experiences, skills, and coursework."
