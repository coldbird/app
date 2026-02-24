import json

d = json.load(open("coverage/coverage-final.json"))
base = "/Users/soni/work/elitale/mailbox-management/"

for fpath, data in sorted(d.items()):
    rel = fpath.replace(base, "")
    uncov_stmts = [k for k, v in data["statementMap"].items() if data["s"].get(k, 0) == 0]
    uncov_branches = []
    for k, counts in data["branchMap"].items():
        for i, c in enumerate(data["b"].get(k, [])):
            if c == 0:
                loc = counts["locations"][i] if i < len(counts["locations"]) else counts["loc"]
                uncov_branches.append(f"L{loc['start']['line']}")
    uncov_fns = [f"L{data['fnMap'][k]['loc']['start']['line']}" for k in data["fnMap"] if data["f"].get(k, 0) == 0]
    if uncov_stmts or uncov_branches or uncov_fns:
        uncov_stmt_lines = sorted(set(f"L{data['statementMap'][k]['start']['line']}" for k in uncov_stmts))
        print(f"\n{rel}:")
        if uncov_stmt_lines:
            print(f"  stmts: {', '.join(uncov_stmt_lines)}")
        if uncov_branches:
            print(f"  branches: {', '.join(sorted(set(uncov_branches)))}")
        if uncov_fns:
            print(f"  fns: {', '.join(sorted(set(uncov_fns)))}")
