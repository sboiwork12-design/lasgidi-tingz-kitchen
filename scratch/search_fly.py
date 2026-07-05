import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'function flyToCart', content))
print(f"Found {len(matches)} flyToCart functions:")
for i, m in enumerate(matches):
    start = m.start()
    print(f"\n--- Match #{i+1} at index {start} ---")
    print(content[start:start+400])
    print("=" * 60)
