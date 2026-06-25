# /tracker — View and manage job applications

Display all tracked applications and optionally export to Excel.

## Steps

1. Call `get_applications`.

2. If no applications exist:
   > "No applications tracked yet. Run `/apply` on a job to start tracking."
   Stop here.

3. Display applications grouped by status in this order: interviewing → applied → saved → offered → rejected.

   For each group, show a table:
   ```
   APPLIED (3)
   ───────────────────────────────────────────────────────
   Company              Job Title                  Applied
   State Street         Business Architecture...   Jun 18
   ...
   ```

   For each application, show:
   - Company, job title (truncated to 40 chars), status, applied date
   - If resumePath or coverLetterPath exists, show ✓ Resume / ✓ Cover Letter
   - If notes exist, show them below the row

4. Show a summary line:
   > "X total  ·  Y applied  ·  Z interviewing  ·  ..."

5. Offer actions:
   > "What would you like to do?
   > - **export** — export to Excel spreadsheet
   > - **update [company]** — change status or add notes
   > - **add** — manually add an application not created via /apply"

6. **If user says "export"** (or any variant like "export to excel", "download", "spreadsheet"):
   - Run: `python3 scripts/export_tracker.py`
   - Tell the user: "Exported to `data/applications-YYYY-MM-DD.xlsx` — open it in Excel or Numbers."
   - Offer to open it: "Want me to open the file?"
   - If yes: run `open data/applications-YYYY-MM-DD.xlsx`

7. **If user says "update [company]"**:
   - Show the current entry for that company.
   - Ask: "What would you like to change? (status / notes / applied date)"
   - Accept status values: saved, applied, interviewing, rejected, offered
   - Call `save_application` with the updated fields.
   - Confirm: "Updated."

8. **If user says "add"**:
   - Ask for: company name, job title, status, applied date (optional), notes (optional)
   - Call `save_application` with a placeholder jobId if no NUworks job is linked.
   - Confirm: "Added."
