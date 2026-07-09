#!/usr/bin/env python3
# Heuristic AI-writing-pattern checker for resumes/cover letters.
# Approximates the computable signals real AI detectors use (burstiness, punctuation
# fingerprints, structural repetition, buzzword frequency) without calling any
# external AI-detector API or requiring an account/API key.
#
# Does NOT compute perplexity — that requires scoring token-level probabilities
# under a reference language model, which isn't available locally here. Perplexity
# is usually the most heavily weighted signal in real detectors, so a clean report
# from this script reduces detector-triggering patterns but guarantees nothing
# about any specific tool's score.
#
# Usage: python3 scripts/ai_pattern_check.py <path-to-resume-or-cover-letter>
# Accepts .pdf, .md, or .txt.

import sys
import re
import subprocess
import statistics
from pathlib import Path

BUZZWORDS = [
    "leverage", "leveraging", "utilize", "utilizing", "delve", "delving", "foster", "fostering",
    "crucial", "vital", "robust", "innovative", "cutting-edge", "multifaceted", "seamlessly",
    "streamline", "streamlining", "furthermore", "in conclusion", "it is worth noting",
    "demonstrated ability to", "boasts", "underscores", "notably", "paramount", "meticulous",
    "unparalleled", "tapestry", "landscape", "elevate", "game-changer", "top-notch",
    "in today's", "in the realm of", "the fact that", "holistic", "synergy", "synergies",
]


def get_text(path: Path) -> str:
    if path.suffix.lower() == ".pdf":
        result = subprocess.run(
            ["pdftotext", "-layout", str(path), "-"],
            capture_output=True, text=True, check=True,
        )
        return result.stdout
    return path.read_text()


def extract_bullets(text: str) -> list:
    # Only true list markers ("- " or "• " at line start), not markdown
    # emphasis like **bold** or *italic* which also start with "*".
    bullets = []
    for line in text.splitlines():
        stripped = line.strip()
        m = re.match(r"^[-•]\s+(.*)", stripped)
        if m and len(m.group(1)) > 2:
            bullets.append(m.group(1).strip())
    return bullets


def word_count(s: str) -> int:
    return len(re.findall(r"[A-Za-z0-9']+", s))


def burstiness(bullets: list) -> dict:
    lengths = [word_count(b) for b in bullets if word_count(b) > 0]
    if len(lengths) < 2:
        return {"n": len(lengths), "mean": None, "stdev": None, "cv": None, "lengths": lengths}
    mean = statistics.mean(lengths)
    stdev = statistics.stdev(lengths)
    cv = stdev / mean if mean else 0
    return {"n": len(lengths), "mean": round(mean, 1), "stdev": round(stdev, 1), "cv": round(cv, 2), "lengths": lengths}


def punctuation_fingerprint(bullets: list) -> dict:
    # Scoped to bullet text only — em dashes used as structural separators in
    # headers/titles (e.g. "Executive Committee — Treasurer") are expected and
    # allowed; only em-dash use inside bullet prose is a detector-relevant tell.
    bullet_text = " ".join(bullets)
    words = word_count(bullet_text)
    em_dash = bullet_text.count("—")
    semicolon = bullet_text.count(";")
    return {
        "em_dash_count": em_dash,
        "em_dash_per_100_words": round(em_dash / words * 100, 2) if words else 0,
        "semicolon_count": semicolon,
        "semicolon_per_100_words": round(semicolon / words * 100, 2) if words else 0,
    }


def structural_repetition(bullets: list) -> dict:
    # Only flags the actual AI-tell shape: the bullet's FINAL clause (after its
    # last comma) opens with a gerund, e.g. "Built X, reducing Y." A comma
    # appearing earlier in a long sentence with an unrelated mid-sentence
    # "-ing" word (e.g. "...schema spanning the market...") is not this pattern.
    openers = []
    gerund_endings = 0
    for b in bullets:
        m = re.match(r"([A-Za-z]+)", b)
        if m:
            openers.append(m.group(1).lower())
        clause = b.rstrip(".").rsplit(",", 1)[-1].strip()
        if "," in b and re.match(r"^\w+ing\b", clause):
            gerund_endings += 1
    opener_counts = {}
    for o in openers:
        opener_counts[o] = opener_counts.get(o, 0) + 1
    repeated_openers = {o: c for o, c in opener_counts.items() if c > 1}
    return {
        "total_bullets": len(bullets),
        "repeated_openers": repeated_openers,
        "gerund_ending_count": gerund_endings,
        "gerund_ending_pct": round(gerund_endings / len(bullets) * 100, 1) if bullets else 0,
    }


def buzzword_scan(text: str) -> dict:
    lower = text.lower()
    hits = {}
    for word in BUZZWORDS:
        count = lower.count(word)
        if count:
            hits[word] = count
    return hits


def lexical_diversity(text: str) -> float:
    words = re.findall(r"[A-Za-z']+", text.lower())
    if not words:
        return 0.0
    return round(len(set(words)) / len(words), 2)


def report(path: Path):
    text = get_text(path)
    bullets = extract_bullets(text)

    print(f"\n=== AI Pattern Check: {path.name} ===\n")

    b = burstiness(bullets)
    print("Burstiness (bullet-length variance):")
    if b["mean"] is None:
        print("  Not enough bullets to measure.")
    else:
        print(f"  {b['n']} bullets | mean {b['mean']} words | stdev {b['stdev']} | CV {b['cv']}")
        if b["cv"] < 0.25:
            print("  ⚠ LOW burstiness — bullet lengths are unusually uniform (AI-detector-like). Aim for CV > 0.3.")
        else:
            print("  ✓ Healthy variation in bullet length.")

    p = punctuation_fingerprint(bullets)
    print("\nPunctuation fingerprint (bullet text only, excludes header separators):")
    print(f"  Em dashes: {p['em_dash_count']} ({p['em_dash_per_100_words']} per 100 words)")
    print(f"  Semicolons: {p['semicolon_count']} ({p['semicolon_per_100_words']} per 100 words)")
    if p["em_dash_per_100_words"] > 1.5:
        print("  ⚠ Em-dash density is high — a well-documented Claude/GPT stylistic tell.")
    else:
        print("  ✓ Em-dash density within normal range.")

    s = structural_repetition(bullets)
    print("\nStructural repetition:")
    print(f"  {s['total_bullets']} bullets checked")
    if s["repeated_openers"]:
        print(f"  ⚠ Repeated opening verbs: {s['repeated_openers']}")
    else:
        print("  ✓ No repeated opening verbs.")
    print(f"  Bullets ending in a comma + '-ing' outcome clause: {s['gerund_ending_count']} ({s['gerund_ending_pct']}%)")
    if s["gerund_ending_pct"] > 30:
        print("  ⚠ High — vary bullet endings (relative clauses, infinitives, flat statements).")
    else:
        print("  ✓ Bullet endings are reasonably varied.")

    buzz = buzzword_scan(text)
    print("\nBuzzword scan:")
    if buzz:
        print(f"  ⚠ Found: {buzz}")
    else:
        print("  ✓ No flagged buzzwords found.")

    ld = lexical_diversity(text)
    print(f"\nLexical diversity (unique/total word ratio): {ld}")

    print(
        "\nNote: this checks the same signals real AI detectors are known to use "
        "(except perplexity, which requires scoring token probabilities under a "
        "reference language model and can't be computed locally without one). A "
        "clean report reduces detector-triggering patterns but does not guarantee "
        "any specific tool's score.\n"
    )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/ai_pattern_check.py <path-to-resume-or-cover-letter>")
        sys.exit(1)
    report(Path(sys.argv[1]))
