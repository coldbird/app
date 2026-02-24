import sys, json

data = json.load(sys.stdin)
for f in data:
    for m in f["messages"]:
        if m["severity"] == 1 and m.get("ruleId") == "@typescript-eslint/no-non-null-assertion":
            name = f["filePath"].split("mailbox-management/")[-1]
            print(f'{name}:{m["line"]}:{m["column"]}')
