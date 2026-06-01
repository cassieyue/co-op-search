# /prep [job number or title] — Interview prep suite

Generate interview questions, answer coaching, a company research brief, and offer mock interview mode.

## Steps

1. Resolve the job from the cache. Call `get_jobs` and `get_profile`.

2. Generate at least 5 role-specific interview questions across three categories:
   - **Behavioral:** "Tell me about a time you..." — tied to the job's requirements
   - **Technical:** specific to the languages, tools, or domain in the job description
   - **Company-specific:** shows the student has researched the employer

   Present questions numbered and grouped by category.

3. For each question the user wants to practice:
   - Ask them to type or speak their answer
   - Evaluate their answer against the STAR format (Situation, Task, Action, Result)
   - Give specific feedback: what was strong, what was missing, suggest improvements
   - Offer a revised version of their answer if they'd like one

4. Generate a company research brief:
   - Company background (industry, size, what they do)
   - Recent news or announcements relevant to the role
   - Likely interview focus areas based on the job description
   - Note: "This brief is based on my training data — verify recent news before your interview."

5. Offer mock interview mode:
   - "Want to do a full mock interview? I'll act as the interviewer, ask questions one at a time, and give you a feedback summary at the end."
   - If yes: conduct the session conversationally; ask one question at a time; respond naturally to their answers; when they signal done or after all questions, provide a structured feedback summary covering: strongest answers, areas to improve, overall readiness.
