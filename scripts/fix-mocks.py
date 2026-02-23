import re
import glob

EF = "errorFallback: (e: any, f: string) => e || f"
BT = "boolText: (c: boolean, t: string, f: string) => c ? t : f"

for f in glob.glob("src/**/*.spec.*", recursive=True):
    with open(f) as fh:
        content = fh.read()
    if 'jest.mock("@/lib/utils"' not in content:
        continue
    orig = content

    # Step 1: Remove any existing errorFallback/boolText entries (cleanup)
    content = re.sub(r"\s*errorFallback:\s*\(e:\s*any,\s*f:\s*string\)\s*=>\s*e\s*\|\|\s*f,?", "", content)
    content = re.sub(r"\s*boolText:\s*\(c:\s*boolean,\s*t:\s*string,\s*f:\s*string\)\s*=>\s*c\s*\?\s*t\s*:\s*f,?", "", content)

    # Step 2: Add exactly one errorFallback + boolText to each mock factory
    # Multi-line: ({ followed by newline
    content = re.sub(
        r'(jest\.mock\("@/lib/utils",\s*\(\)\s*=>\s*\(\{)\n',
        r"\1\n  " + EF + ",\n  " + BT + ",\n",
        content,
    )
    # Single-line: ({ followed by horizontal whitespace (NOT newline)
    content = re.sub(
        r'(jest\.mock\("@/lib/utils",\s*\(\)\s*=>\s*\(\{)[ \t]+',
        r"\1 " + EF + ", " + BT + ", ",
        content,
    )

    if content != orig:
        with open(f, "w") as fh:
            fh.write(content)
        print(f"Updated: {f}")
    else:
        print(f"No change: {f}")
