import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'cartItems', content))
print(f"Found {len(matches)} occurrences of cartItems in index.html:")
for i, m in enumerate(matches):
    start = max(0, m.start() - 100)
    end = min(len(content), m.end() + 200)
    print(f"--- Occurrence #{i+1} at index {m.start()} ---")
    print(content[start:end])
    print("-" * 50)
