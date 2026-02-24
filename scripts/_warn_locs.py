import sys, json

data = json.load(sys.stdin)
for f in data:
    for m in f["messages"]:
        rule = m.get("ruleId")
        if m["severity"] == 1 and rule in ["no-console", "@next/next/no-img-element", "jsx-a11y/role-has-required-aria-props", None]:
            name = f["filePath"].split("mailbox-management/")[-1]
            print(f'{rule or "parse"}  {name}:{m["line"]}')
