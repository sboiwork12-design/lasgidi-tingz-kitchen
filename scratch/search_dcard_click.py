import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for event listener on dcard
matches = list(re.finditer(r'\.dcard', content))
print(f"Total occurrences of '.dcard': {len(matches)}")
for m in matches:
    start = max(0, m.start() - 100)
    end = min(len(content), m.end() + 300)
    print(f"--- Match at {m.start()} ---")
    print(content[start:end])
    print("-" * 60)
