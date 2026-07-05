import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'/\* ── QUANTITY CONFIRM CLICK ── \*/', content))
print(f"Found {len(matches)} occurrences:")
for i, m in enumerate(matches):
    start = m.start()
    print(f"\n--- Occurrence #{i+1} at index {start} ---")
    print(content[start-200:start+1200])
    print("=" * 60)
