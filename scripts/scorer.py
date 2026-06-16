#!/usr/bin/env python3
"""
NUworks job scorer — scores cached jobs against the student profile using Claude Haiku.

Reads:  data/profile.json      (student profile)
        data/jobs-cache.json   (jobs fetched by /scan)
Writes: data/jobs-cache.json   (adds matchScore, matchReasons, scoredAt to each job)

Usage:
    ANTHROPIC_API_KEY=sk-... python scripts/scorer.py

Options (env vars):
    SCORE_ALL=1       Re-score even jobs scored within the last 24h
    BATCH_SIZE=10     Jobs per API call (default 10)
    DRY_RUN=1         Print what would be scored without calling the API
"""

import json
import os
import sys
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

try:
    import anthropic
except ImportError:
    sys.exit("anthropic package not installed — run: pip install anthropic")

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------

SCRIPT_DIR  = Path(__file__).parent
DATA_DIR    = SCRIPT_DIR.parent / "data"
PROFILE_PATH = DATA_DIR / "profile.json"
CACHE_PATH   = DATA_DIR / "jobs-cache.json"

MODEL        = "claude-haiku-4-5-20251001"
BATCH_SIZE   = int(os.environ.get("BATCH_SIZE", "10"))
SCORE_TTL    = timedelta(hours=24)
SCORE_ALL    = os.environ.get("SCORE_ALL", "") == "1"
DRY_RUN      = os.environ.get("DRY_RUN", "") == "1"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def load_json(path: Path) -> dict:
    with open(path) as f:
        return json.load(f)


def save_json(path: Path, data: dict) -> None:
    with open(path, "w") as f:
        json.dump(data, f, indent=2)


def needs_scoring(job: dict) -> bool:
    if job.get("expired"):
        return False
    if SCORE_ALL:
        return True
    scored_at = job.get("scoredAt")
    if not scored_at:
        return True
    try:
        t = datetime.fromisoformat(scored_at)
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        return datetime.now(timezone.utc) - t > SCORE_TTL
    except ValueError:
        return True


def build_system_prompt(profile: dict) -> str:
    name    = profile.get("name", "Student")
    major   = profile.get("major", "")
    gpa     = profile.get("gpa", "")
    skills  = ", ".join(profile.get("skills", []))
    roles   = ", ".join(profile.get("targetRoles", []))
    industries = ", ".join(profile.get("targetIndustries", []))
    locations  = ", ".join(profile.get("targetLocations", []))

    def fmt_exp(e):
        bullets = "; ".join(e.get("bullets", []))
        return (f"- {e.get('title')} at {e.get('company')} "
                f"({e.get('startDate', '')}–{e.get('endDate', 'present')}): {bullets}")

    def fmt_proj(p):
        tech    = ", ".join(p.get("techStack", []))
        bullets = "; ".join(p.get("bullets", []))
        return f"- {p.get('name')} ({tech}): {bullets}"

    exps   = "\n".join(fmt_exp(e) for e in profile.get("experiences", []))
    projs  = "\n".join(fmt_proj(p) for p in profile.get("projects", []))
    courses = ", ".join(profile.get("coursework", []))
    awards  = ", ".join(profile.get("awards", []))

    return f"""You are a job-fit scorer for a Northeastern University co-op student.

STUDENT PROFILE:
Name: {name}
Major: {major}{f" | GPA: {gpa}" if gpa else ""}
Target roles: {roles}
Target industries: {industries}
Target locations: {locations}
Awards: {awards}

Skills: {skills}

Work Experience:
{exps}

Projects:
{projs}

Coursework: {courses}

SCORING TASK:
You will receive a JSON array of job postings. Score each one 0–100 for fit.

Scoring rubric:
- Role alignment (40 pts): Does the job function match target roles and past experience?
- Skills match (25 pts): Do the student's skills cover what this role needs?
- Industry/location fit (20 pts): Does it match target industries/locations? Remote = always ok.
- Level appropriateness (15 pts): Is this a co-op/intern level role, not senior/director?

Return ONLY a JSON array — no prose, no markdown fences. Each element:
{{"jobId": "...", "score": <integer 0-100>, "reasons": ["specific reason 1", "specific reason 2", "specific reason 3"]}}

Reasons must be specific — cite actual skills, experiences, or courses from the profile."""


def strip_fences(text: str) -> str:
    """Remove markdown ```json ... ``` wrappers if present."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        # drop first line (```json or ```) and last line (```)
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


def score_batch(client, system_prompt: str, batch: list[dict]) -> list[dict]:
    """Send one batch to the API, return scored results. Retries up to 3x."""
    payload = [
        {
            "jobId":    j["id"],
            "title":    j["title"],
            "company":  j["company"],
            "location": j.get("location", ""),
            "payRange": j.get("payRange", ""),
            "deadline": j.get("deadline", ""),
            "jobStart": j.get("jobStart", ""),
            "jobEnd":   j.get("jobEnd", ""),
        }
        for j in batch
    ]

    user_msg = f"Score these {len(batch)} jobs:\n\n{json.dumps(payload, indent=2)}"

    for attempt in range(3):
        try:
            resp = client.messages.create(
                model=MODEL,
                max_tokens=2048,
                system=system_prompt,
                messages=[{"role": "user", "content": user_msg}],
            )
            text = strip_fences(resp.content[0].text)
            return json.loads(text)

        except json.JSONDecodeError as e:
            print(f"\n    [warn] JSON parse error (attempt {attempt + 1}): {e}")
            if attempt == 2:
                return []

        except anthropic.RateLimitError:
            wait = 5 * (2 ** attempt)
            print(f"\n    [rate limit] waiting {wait}s…", end="", flush=True)
            time.sleep(wait)

        except anthropic.APIError as e:
            print(f"\n    [api error] attempt {attempt + 1}: {e}")
            if attempt == 2:
                return []
            time.sleep(2 * (2 ** attempt))

    return []


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    if not DRY_RUN and not os.environ.get("ANTHROPIC_API_KEY"):
        sys.exit("Error: ANTHROPIC_API_KEY environment variable not set.\n"
                 "Get a key at https://console.anthropic.com/ and set it:\n"
                 "  export ANTHROPIC_API_KEY=sk-ant-...")

    if not PROFILE_PATH.exists():
        sys.exit(f"Error: profile not found at {PROFILE_PATH}\nRun /profile in Claude Code first.")

    if not CACHE_PATH.exists():
        sys.exit(f"Error: jobs cache not found at {CACHE_PATH}\nRun /scan in Claude Code first.")

    profile = load_json(PROFILE_PATH)
    cache   = load_json(CACHE_PATH)
    all_jobs = cache.get("jobs", [])

    to_score = [j for j in all_jobs if needs_scoring(j)]
    skip_count = len(all_jobs) - len(to_score)
    expired_count = sum(1 for j in all_jobs if j.get("expired"))

    print(f"Jobs in cache:    {len(all_jobs)}")
    print(f"  Expired:        {expired_count}")
    print(f"  Score fresh:    {skip_count - expired_count}")
    print(f"  Need scoring:   {len(to_score)}")

    if not to_score:
        print("\nNothing to score — all active jobs are fresh. Use SCORE_ALL=1 to force re-score.")
        return

    if DRY_RUN:
        print(f"\n[dry run] Would score {len(to_score)} jobs in "
              f"{-(-len(to_score) // BATCH_SIZE)} batches of {BATCH_SIZE}. Exiting.")
        return

    client = anthropic.Anthropic()
    system_prompt = build_system_prompt(profile)
    job_index = {j["id"]: j for j in all_jobs}

    batches = [to_score[i:i + BATCH_SIZE] for i in range(0, len(to_score), BATCH_SIZE)]
    total_scored = 0

    print(f"\nScoring in {len(batches)} batches of up to {BATCH_SIZE} (model: {MODEL})…\n")

    for i, batch in enumerate(batches):
        print(f"  Batch {i + 1}/{len(batches)} ({len(batch)} jobs)…", end=" ", flush=True)
        results = score_batch(client, system_prompt, batch)

        now = datetime.now(timezone.utc).isoformat()
        for r in results:
            jid = r.get("jobId")
            if jid and jid in job_index:
                job_index[jid]["matchScore"]   = r.get("score")
                job_index[jid]["matchReasons"] = r.get("reasons", [])
                job_index[jid]["scoredAt"]     = now
                total_scored += 1

        print(f"{len(results)} scored")

        # Polite pause between batches — avoids hitting per-minute token limits
        if i < len(batches) - 1:
            time.sleep(0.5)

    cache["jobs"] = list(job_index.values())
    save_json(CACHE_PATH, cache)

    print(f"\n✓ {total_scored}/{len(to_score)} jobs scored → {CACHE_PATH}")

    # Top 10 summary
    ranked = sorted(
        [j for j in cache["jobs"] if j.get("matchScore") is not None and not j.get("expired")],
        key=lambda j: j["matchScore"],
        reverse=True,
    )[:10]

    if ranked:
        print("\nTop 10 matches:")
        for rank, j in enumerate(ranked, 1):
            score    = j["matchScore"]
            deadline = f"  (deadline: {j['deadline']})" if j.get("deadline") else ""
            print(f"  #{rank:2d}  [{score:3d}]  {j['title']} — {j['company']}{deadline}")
            for reason in j.get("matchReasons", [])[:2]:
                print(f"            • {reason}")


if __name__ == "__main__":
    main()
