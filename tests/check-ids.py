#!/usr/bin/env python3
"""Sanity check for requirement identifiers: unique, sequential, and cross-referenced."""
import re, sys, collections
text = open(sys.argv[1] if len(sys.argv) > 1 else "docs/01-requirements.md", encoding="utf-8").read()
problems = []
for prefix in ["FR", "NFR", "US", "AC", "B", "R"]:
    defined = re.findall(r"^\| (%s-\d\d)\b" % prefix, text, flags=re.M)
    dup = [k for k, v in collections.Counter(defined).items() if v > 1]
    if dup: problems.append(f"{prefix}: duplicate definitions {dup}")
    nums = sorted(int(d.split("-")[1]) for d in set(defined))
    if nums and nums != list(range(1, nums[-1] + 1)): problems.append(f"{prefix}: gaps in numbering {nums}")
    print(f"{prefix}: {len(set(defined))} defined")
fr = set(re.findall(r"^\| (FR-\d\d)\b", text, flags=re.M)); nfr = set(re.findall(r"^\| (NFR-\d\d)\b", text, flags=re.M))
stories = "\n".join(l for l in text.splitlines() if l.startswith("| US-") and "As a" not in l)
used = set(re.findall(r"(?:N?FR-\d\d)", stories))
for r in sorted((fr | nfr) - used): problems.append(f"{r} is not covered by any user story")
acs = re.findall(r"^\| (AC-\d\d) \| (US-\d\d)", text, flags=re.M)
usn = set(re.findall(r"^\| (US-\d\d)\b", text, flags=re.M))
for us in sorted(usn - {u for _, u in acs}): problems.append(f"{us} has no acceptance criterion")
backlog = "\n".join(l for l in text.splitlines() if l.startswith("| B-"))
for r in sorted((fr | nfr) - set(re.findall(r"N?FR-\d\d", backlog))): problems.append(f"{r} is not in the backlog")
print("PROBLEMS:" if problems else "OK: no problems"); [print(" -", p) for p in problems]
sys.exit(1 if problems else 0)
