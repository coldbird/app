#!/usr/bin/env python3
"""Analyze coverage-final.json to find uncovered branches and functions."""
import json
import sys

with open("coverage/coverage-final.json") as f:
    data = json.load(f)

results = []
for filepath, info in data.items():
    short = filepath.split("mailbox-management/")[-1] if "mailbox-management/" in filepath else filepath

    # Uncovered branches
    bmap = info.get("branchMap", {})
    uncov_branches = []
    for bid, counts in info.get("b", {}).items():
        for i, c in enumerate(counts):
            if c == 0:
                binfo = bmap.get(bid, {})
                loc = binfo.get("locations", [{}])
                loc_info = loc[i] if i < len(loc) else loc[0] if loc else {}
                line = loc_info.get("start", {}).get("line", binfo.get("loc", {}).get("start", {}).get("line", "?"))
                btype = binfo.get("type", "?")
                uncov_branches.append(f"L{line}({btype})")

    # Uncovered functions
    fmap = info.get("fnMap", {})
    uncov_funcs = []
    for fid, count in info.get("f", {}).items():
        if count == 0:
            finfo = fmap.get(fid, {})
            name = finfo.get("name", "?")
            line = finfo.get("loc", {}).get("start", {}).get("line", "?")
            uncov_funcs.append(f"{name}@L{line}")

    if uncov_branches or uncov_funcs:
        results.append((len(uncov_branches) + len(uncov_funcs), short, uncov_branches, uncov_funcs))

results.sort(key=lambda x: -x[0])
for _, f, ub, uf in results:
    print(f"\n{f}")
    if ub:
        print(f"  BRANCHES({len(ub)}): {' '.join(ub)}")
    if uf:
        print(f"  FUNCTIONS({len(uf)}): {' '.join(uf)}")
