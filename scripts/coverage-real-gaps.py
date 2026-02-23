import json
import sys

with open("coverage/coverage-final.json") as f:
    data = json.load(f)

phantom_b = 0
phantom_f = 0
real_b = 0
real_f = 0
real_files = []
phantom_only_files = []

for path, info in data.items():
    rel = path.replace("/Users/soni/work/elitale/mailbox-management/", "")
    file_real_b = 0
    file_real_f = 0
    file_phantom_b = 0
    file_phantom_f = 0
    branch_details = []

    for bid, bm in info.get("branchMap", {}).items():
        for i, c in enumerate(info["b"].get(bid, [])):
            if c == 0:
                loc = bm["loc"]
                sl = loc["start"]["line"]
                el = loc["end"]["line"]
                btype = bm["type"]
                # Phantom: spans entire file, type=branch, count=0
                if btype == "branch" and sl == 1 and el == loc["end"]["line"]:
                    # Check if the branch spans the whole file
                    all_lines = set()
                    for sid, sm in info.get("statementMap", {}).items():
                        all_lines.add(sm["end"]["line"])
                    max_line = max(all_lines) if all_lines else el
                    if el >= max_line - 1:
                        phantom_b += 1
                        file_phantom_b += 1
                        continue
                real_b += 1
                file_real_b += 1
                branch_details.append(f"L{sl}({btype})")

    for fid, fm in info.get("fnMap", {}).items():
        if info["f"].get(fid, 1) == 0:
            if fm.get("name") == "(empty-report)":
                phantom_f += 1
                file_phantom_f += 1
            else:
                real_f += 1
                file_real_f += 1

    if file_real_b > 0 or file_real_f > 0:
        real_files.append((file_real_b + file_real_f, rel, file_real_b, file_real_f, branch_details))
    elif file_phantom_b > 0 or file_phantom_f > 0:
        phantom_only_files.append(rel)

real_files.sort(reverse=True)
print(f"Phantom: {phantom_b} branches, {phantom_f} functions (V8 artifacts in {len(phantom_only_files)} phantom-only files)")
print(f"Real:    {real_b} branches, {real_f} functions in {len(real_files)} files")
print()

if "--detail" in sys.argv:
    for _, rel, ub, uf, details in real_files:
        parts = []
        if ub:
            parts.append(f"{ub}B")
        if uf:
            parts.append(f"{uf}F")
        det = " " + ",".join(details) if details else ""
        print(f"  {rel}: {' '.join(parts)}{det}")
    print()
    print("Phantom-only files:")
    for f in sorted(phantom_only_files):
        print(f"  {f}")
else:
    for _, rel, ub, uf, details in real_files:
        parts = []
        if ub:
            parts.append(f"{ub}B")
        if uf:
            parts.append(f"{uf}F")
        print(f"  {rel}: {' '.join(parts)}")
