import json

with open("coverage/coverage-final.json") as f:
    data = json.load(f)

gaps = []
for path, info in data.items():
    short = path.replace("/Users/soni/work/elitale/mailbox-management/", "")
    uncov_b = 0
    branch_details = []
    for bid, bdata in info.get("branchMap", {}).items():
        counts = info["b"].get(bid, [])
        for i, loc in enumerate(bdata.get("locations", [])):
            count = counts[i] if i < len(counts) else 0
            if count == 0:
                uncov_b += 1
                start = loc.get("start", {})
                end = loc.get("end", {})
                branch_details.append(
                    f"    B L{start.get('line','?')}-L{end.get('line','?')} col{start.get('column','?')}-{end.get('column','?')} type={bdata.get('type','?')}"
                )
    uncov_f = 0
    func_details = []
    for fid, fdata in info.get("fnMap", {}).items():
        if info["f"].get(fid, 0) == 0:
            uncov_f += 1
            loc = fdata.get("loc", {}).get("start", {})
            func_details.append(
                f"    F L{loc.get('line','?')} {fdata.get('name','anon')}"
            )
    if uncov_b > 0 or uncov_f > 0:
        gaps.append((short, uncov_b, uncov_f, branch_details, func_details))

gaps.sort(key=lambda x: -(x[1] + x[2]))
total_b = sum(g[1] for g in gaps)
total_f = sum(g[2] for g in gaps)
print(f"Total uncovered: {total_b}B {total_f}F across {len(gaps)} files\n")
for path, ub, uf, bd, fd in gaps:
    print(f"=== {path} ({ub}B {uf}F) ===")
    for d in bd:
        print(d)
    for d in fd:
        print(d)
