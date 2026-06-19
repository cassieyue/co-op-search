# /profile-review — Profile content quality audit

Review each experience, project, and course in your profile to ensure there is enough specific detail to write strong, JD-targeted resume bullets. If entries are thin, ask the user for more content — using their words, not invented ones.

---

## What makes content sufficient

A resume bullet needs three things: an **action**, an **object**, and at least one **specific detail** (a tool, a number, or a named outcome). Without these, tailoring to a JD means guessing — and guessing leads to fabrication.

### Sufficiency checklist per entry type

**Experience / job role — minimum to write strong bullets:**
- [ ] 2+ specific tasks described (not just a restatement of the job title)
- [ ] At least 1 tool, software, or platform named
- [ ] At least 1 number or scale indicator (team size, dataset size, %, frequency, dollar amount, timeframe)
- [ ] At least 1 outcome or result (what changed, what was produced, what decision was informed)
- [ ] Stakeholders or collaborators mentioned (who you worked with or served)

**Project — minimum to write strong bullets:**
- [ ] Problem or goal stated (what were you trying to solve or build?)
- [ ] Your specific contribution described (especially important for team projects — what did *you* own?)
- [ ] Methods or approach mentioned (how did you do it?)
- [ ] Tools or technologies named
- [ ] Outcome or result described (did it work? any metrics, user feedback, or decisions it informed?)

**Course — minimum to write strong bullets:**
- [ ] Key topics or concepts covered (not just the course name)
- [ ] At least 1 notable assignment, project, or deliverable
- [ ] Tools or software used in the course (if any)

### Scoring labels

| Label | Meaning |
|-------|---------|
| **Rich** | All checklist items present — ready to tailor for any JD |
| **Adequate** | Most items present — can tailor but gaps may limit specificity for some JDs |
| **Thin** | 2+ items missing — tailoring will require fabrication, which is not allowed |

---

## Steps

1. Call `get_profile`.

2. **Score every entry** against the checklist above. For each check: ✓ present · △ vague (present but too generic to be useful) · ✗ missing.

3. **Present the full report** before asking any questions. Group by section:

   ```
   Experiences
   ───────────
   ✓ Rich     | [Title] @ [Company] ([dates])
   △ Adequate | [Title] @ [Company] — missing: [item], [item]
   ✗ Thin     | [Title] @ [Company] — missing: [item], [item], [item]

   Projects
   ────────
   ✓ Rich     | [Project name]
   ✗ Thin     | [Project name] — missing: [item], [item]

   Courses
   ───────
   △ Adequate | [Course name] — missing: [item]
   ✗ Thin     | [Course name] — missing: [item], [item]
   ```

   After showing the report, say: "I'll work through the thin and adequate entries one at a time. You can skip any you don't want to add detail to."

4. **Address each Thin or Adequate entry — one at a time.** Do not batch questions across multiple entries.

   For a **Thin or Adequate experience**, ask:

   > "Let me ask a few questions about your [Title] role at [Company].
   >
   > [Ask only about the missing items — do not repeat items already present. Use these phrasings:]
   > - Tasks: 'What were your main day-to-day responsibilities? Give me 2–3 things you actually did — not just from the job description, but what you spent your time on.'
   > - Tools: 'What tools, software, or platforms did you use? Even basics count — Excel, Salesforce, Python, Tableau, PowerPoint, etc.'
   > - Scale: 'Any numbers you remember? Team size, how many customers you touched, how often you did something, a before/after improvement, a dollar amount, a percentage?'
   > - Outcome: 'What was the result of your work? Did anything change, improve, or get produced because of what you did?'
   > - Stakeholders: 'Who did you work with or for? Other teams, clients, vendors, leadership?'"

   For a **Thin or Adequate project**, ask:

   > "A few questions about [Project name]:
   >
   > [Ask only about the missing items:]
   > - Goal: 'What problem were you solving, or what were you trying to build?'
   > - Contribution: 'What specifically did you own or build? (If a team project, what was your part?)'
   > - Methods: 'How did you approach it? What process or methodology did you use?'
   > - Tools: 'What tools, languages, or software did you use?'
   > - Outcome: 'What was the result? Did it work? Any metrics, user feedback, or decisions it informed?'"

   For a **Thin or Adequate course**, ask:

   > "A couple of questions about [Course name]:
   >
   > [Ask only about the missing items:]
   > - Topics: 'What were the main subjects or concepts covered in this course?'
   > - Assignment: 'Did you complete a notable project, case study, or assignment? What was it?'
   > - Tools: 'Did you use any software or tools in the course? (Excel, Python, R, Figma, etc.)'"

5. **Draft proposed additions** from the user's answers — using their words, not invented ones:
   - Convert answers into 1–3 bullet-style phrases ready to add to the profile
   - Show the proposed update clearly:
     ```
     Here's how I'd capture that in your profile:

     • [Bullet using user's exact words and details]
     • [Second bullet if applicable]
     ```
   - Ask: "Does that capture it accurately? Any corrections before I save?"
   - Do not paraphrase in a way that changes or embellishes the facts. If the user is vague, write a vaguer-but-true bullet rather than a specific-but-invented one.

6. **Save after each confirmed update** — call `save_profile` with the updated entry. Confirm: "Saved. Moving to the next entry."

7. **Allow skipping** — if the user says "skip", "move on", or similar for any entry, note it and continue. Do not circle back unless the user asks.

8. **Final summary** after all entries are addressed:

   - Re-score all entries and show the updated report
   - If all entries are Adequate or Rich:
     > "Your profile now has enough content to tailor for most JDs. Run `/apply [job]` when you're ready."
   - If any entries remain Thin (user skipped):
     > "These entries are still thin: [list]. That's fine — just note that `/apply` may pause and ask you for more detail when matching one of them to a JD requirement."
   - Offer: "Want me to re-run `/scan` to re-score your job matches with the updated profile?"
