# /jobs [keyword] — Show cached ranked job list

Display the cached job list ranked against the student's profile. Does not trigger a scrape.
Optionally filter by keyword: `/jobs data engineering` returns only jobs matching that term.

## Steps

1. Check whether the user provided a keyword argument after `/jobs`.

2. Call `get_jobs` and `get_profile` in parallel.
   - If a keyword was provided, pass it as the `query` parameter to `get_jobs`.

3. If `jobs` is empty:
   - If a keyword was provided: "No jobs matched \"<keyword>\" in the cache. Try a different term or run `/scan` to refresh listings."
   - Otherwise: "No jobs cached yet — run `/scan` to fetch listings from NUworks."

4. If `lastScrapedAt` is more than 3 days ago (or null), show a warning: "Cache is X days old — run `/scan` to refresh."

5. Score and rank jobs the same way as `/scan` (steps 4–5 in scan.md).

6. If a keyword was provided, note at the top: "Showing results filtered by \"<keyword>\"."

7. Present the ranked list and offer: "Type `/apply <job number>` to start an application."
