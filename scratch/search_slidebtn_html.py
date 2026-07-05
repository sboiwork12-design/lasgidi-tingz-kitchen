import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for '<.*id=["\']slideBtn["\'].*>'
for m in re.finditer(r'<[^>]*id=["\']slideBtn["\'][^>]*>', content):
    print(f"Match: {m.group()}")
    start = max(0, m.start() - 100)
    end = min(len(content), m.end() + 200)
    print(content[start:end])
    print("-" * 50)
