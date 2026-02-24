import json

d = json.load(open("coverage/coverage-summary.json"))
for f, m in sorted(d.items()):
    if f == "total":
        continue
    rel = f.replace("/Users/soni/work/elitale/mailbox-management/", "")
    for metric in ["statements", "branches", "functions", "lines"]:
        if m[metric]["pct"] < 100:
            uncov = m[metric]["total"] - m[metric]["covered"]
            print(f'{rel}: {metric} = {m[metric]["pct"]}% ({uncov} uncov)')
