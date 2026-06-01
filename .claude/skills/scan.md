# /scan — Scrape and rank NUworks jobs

Scrape NUworks for new co-op listings and present a ranked job list matched to the student's profile.

## Steps

1. Call `check_session`.
   - If `valid: false`, call `login_nuworks` and wait for the user to complete login before continuing.

2. Call `scrape_nuworks_jobs` (no `since` argument — defaults to last scrape date from cache).
   - If result contains `error: "session_expired"`, call `login_nuworks`, then retry `scrape_nuworks_jobs`.
   - If result contains `error: "selector_failed"`, tell the user: "NUworks page structure may have changed — the scraper needs its selectors updated. See `mcp-server/selectors.json`." Stop.

3. Call `get_profile`.

4. Score every job against the profile in your context window. Score 0–100 across:
   - Major alignment (does the role fit the student's field?)
   - Skills overlap (how many listed skills match job requirements?)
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

6. After presenting the list, offer: "Type `/apply <job number>` to start the application workflow, or ask me about any job."

## Sparse profile handling
If the profile has 0 experiences and fewer than 3 skills, note: "Your profile is sparse — match scores may not be accurate. Run `/profile` to add your experiences, skills, and coursework."
