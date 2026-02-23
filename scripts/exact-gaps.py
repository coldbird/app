#!/usr/bin/env python3
"""Extract exact uncovered branch/function locations from coverage-final.json."""
import json

with open("coverage/coverage-final.json") as f:
    data = json.load(f)

prefix = "/Users/soni/work/elitale/mailbox-management/"

gaps = []
for fpath, cov in data.items():
    rel = fpath.replace(prefix, "")
    bmap = cov.get("branchMap", {})
    bdata = cov.get("b", {})
    uncov_branches = []
    for bid, counts in bdata.items():
        for i, count in enumerate(counts):
            if count == 0:
                bloc = bmap[bid]
                btype = bloc.get("type", "?")
                start_line = bloc["loc"]["start"]["line"]
                end_line = bloc["loc"]["end"]["line"]
                uncov_branches.append((start_line, end_line, btype))
    
    fnmap = cov.get("fnMap", {})
    fdata = cov.get("f", {})
    uncov_fns = []
    for fid, count in fdata.items():
        if count == 0:
            fn = fnmap[fid]
            name = fn.get("name", "(anonymous)")
            start_line = fn["loc"]["start"]["line"]
            uncov_fns.append((start_line, name))
    
    if uncov_branches or uncov_fns:
        gaps.append((rel, uncov_branches, uncov_fns))

gaps.sort(key=lambda x: -(len(x[1]) + len(x[2])))

total_b = sum(len(b) for _, b, _ in gaps)
total_f = sum(len(f) for _, _, f in gaps)
print(f"Total: {total_b}B {total_f}F in {len(gaps)} files\n")

for rel, branches, fns in gaps:
    print(f"=== {rel} ({len(branches)}B {len(fns)}F) ===")
    for sl, el, bt in sorted(branches):
        print(f"  B L{sl}-{el} ({bt})")
    for sl, name in sorted(fns):
        print(f"  F L{sl} {name}")
