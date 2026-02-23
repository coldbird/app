import json

with open("coverage/coverage-final.json") as f:
    data = json.load(f)

files = []
for path, info in data.items():
    rel = path.replace("/Users/soni/work/elitale/mailbox-management/", "")
    
    uncov_b = 0
    for bid in info.get("branchMap", {}):
        for c in info["b"].get(bid, []):
            if c == 0:
                uncov_b += 1
    
    uncov_f = 0
    for fid, count in info.get("f", {}).items():
        if count == 0:
            uncov_f += 1
    
    if uncov_b > 0 or uncov_f > 0:
        files.append((uncov_b + uncov_f, rel, uncov_b, uncov_f))

files.sort(reverse=True)
total_b = sum(f[2] for f in files)
total_f = sum(f[3] for f in files)
print(f"Total: {total_b} branches, {total_f} functions across {len(files)} files")
print()
for _, rel, ub, uf in files:
    parts = []
    if ub:
        parts.append(f"{ub}B")
    if uf:
        parts.append(f"{uf}F")
    print(f"  {rel}: {' '.join(parts)}")
