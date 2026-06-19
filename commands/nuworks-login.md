# /login — Log in to NUworks and save credentials

## Steps

1. Tell the user:
   > "A browser window is about to open. Log in to NUworks normally (including 2FA). Once you're in, I'll automatically navigate to the Jobs page and capture your session — you don't need to do anything else."

2. Call `login_nuworks`. This blocks until credentials are captured or 5 minutes elapse.

3. If `success: true`:
   > "You're logged in. Credentials saved — you won't need to do this again until your session expires (~30–60 min of inactivity). Run /scan to fetch jobs."

4. If `success: false`:
   - Show the error message.
   - Offer the fallback: "You can also paste a cURL from DevTools — open DevTools → Network, find a `/api/v2/jobs` request, right-click → Copy as cURL, and paste it here. I'll call `import_credentials` with it."
