#!/usr/bin/env python3
# Exports applications.json to a formatted Excel spreadsheet.
# Cross-references jobs-cache.json to pull deadline, location, pay, and match score.
# Usage: python3 scripts/export_tracker.py [output_path]

import json
import sys
import os
from datetime import datetime
from pathlib import Path

try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print("Error: openpyxl is required. Run: pip install openpyxl")
    sys.exit(1)

DATA_DIR = Path(__file__).parent.parent / "data"
APPLICATIONS_FILE = DATA_DIR / "applications.json"
JOBS_CACHE_FILE = DATA_DIR / "jobs-cache.json"

STATUS_COLORS = {
    "saved":        "FFF9C4",  # yellow
    "applied":      "C8E6C9",  # green
    "interviewing": "BBDEFB",  # blue
    "offered":      "CE93D8",  # purple
    "rejected":     "FFCDD2",  # red
}

COLUMNS = [
    ("Company",          20),
    ("Job Title",        35),
    ("Status",           14),
    ("Applied Date",     14),
    ("Deadline",         14),
    ("Location",         18),
    ("Pay Range",        16),
    ("Match Score",      13),
    ("Resume",           10),
    ("Cover Letter",     14),
    ("NUworks URL",      40),
    ("Notes",            30),
]

def load_json(path, default):
    if not path.exists():
        return default
    with open(path) as f:
        return json.load(f)

def fmt_date(iso_str):
    if not iso_str:
        return ""
    try:
        return datetime.fromisoformat(iso_str.replace("Z", "+00:00")).strftime("%b %d, %Y")
    except Exception:
        return iso_str[:10]

def build_job_index(jobs_cache):
    return {j["id"]: j for j in jobs_cache.get("jobs", [])}

def export(output_path):
    applications = load_json(APPLICATIONS_FILE, [])
    jobs_cache = load_json(JOBS_CACHE_FILE, {"jobs": []})
    job_index = build_job_index(jobs_cache)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Applications"

    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill("solid", fgColor="1F3864")
    header_align = Alignment(horizontal="center", vertical="center", wrap_text=True)
    thin = Side(style="thin", color="CCCCCC")
    cell_border = Border(left=thin, right=thin, top=thin, bottom=thin)

    # Header row
    for col_idx, (col_name, col_width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=col_idx, value=col_name)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_align
        cell.border = cell_border
        ws.column_dimensions[get_column_letter(col_idx)].width = col_width

    ws.row_dimensions[1].height = 30
    ws.freeze_panes = "A2"

    # Data rows
    for row_idx, app in enumerate(applications, start=2):
        job = job_index.get(app.get("jobId", ""), {})
        status = app.get("status", "saved")
        fill_color = STATUS_COLORS.get(status, "FFFFFF")
        row_fill = PatternFill("solid", fgColor=fill_color)

        row_data = [
            app.get("company", ""),
            app.get("jobTitle", ""),
            status.capitalize(),
            fmt_date(app.get("appliedAt") or app.get("createdAt")),
            fmt_date(job.get("deadline")),
            job.get("location", ""),
            job.get("payRange", ""),
            f"{job['matchScore']}/100" if job.get("matchScore") else "",
            "✓" if app.get("resumePath") else "",
            "✓" if app.get("coverLetterPath") else "",
            job.get("nuworksUrl", ""),
            app.get("notes", ""),
        ]

        for col_idx, value in enumerate(row_data, start=1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.fill = row_fill
            cell.border = cell_border
            cell.alignment = Alignment(vertical="center", wrap_text=True)

            # Center-align short columns
            if col_idx in (3, 4, 5, 8, 9, 10):
                cell.alignment = Alignment(horizontal="center", vertical="center")

        ws.row_dimensions[row_idx].height = 20

    # Summary row at the bottom
    if applications:
        summary_row = len(applications) + 3
        counts = {}
        for app in applications:
            counts[app.get("status", "saved")] = counts.get(app.get("status", "saved"), 0) + 1

        summary_parts = [f"{v} {k}" for k, v in counts.items()]
        ws.cell(row=summary_row, column=1, value=f"Total: {len(applications)}  |  " + "  ·  ".join(summary_parts))
        ws.cell(row=summary_row, column=1).font = Font(italic=True, color="555555")

    # Auto-filter on header row
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}1"

    wb.save(output_path)
    print(f"Exported {len(applications)} application(s) → {output_path}")

if __name__ == "__main__":
    output = sys.argv[1] if len(sys.argv) > 1 else f"data/applications-{datetime.now().strftime('%Y-%m-%d')}.xlsx"
    export(output)
