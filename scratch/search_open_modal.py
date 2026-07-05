import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'openQtyModal', content))
print(f"Found {len(matches)} occurrences of openQtyModal:")
for i, m in enumerate(matches):
    start = max(0, m.start() - 150)
    end = min(len(content), m.end() + 250)
    print(f"\n--- Occurrence #{i+1} at index {m.start()} ---")
    print(content[start:end])
    print("=" * 60)
