# /jobs — Show cached ranked job list

Display the cached job list ranked against the student's profile. Does not trigger a scrape.

## Steps

1. Call `get_jobs` and `get_profile` in parallel.

2. If `jobs` is empty, respond: "No jobs cached yet — run `/scan` to fetch listings from NUworks."

3. If `lastScrapedAt` is more than 3 days ago (or null), show a warning: "Cache is X days old — run `/scan` to refresh."

4. Score and rank jobs the same way as `/scan` (steps 4–5 in scan.md).

5. Present the ranked list and offer: "Type `/apply <job number>` to start an application."
