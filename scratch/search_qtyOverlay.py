import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

matches = list(re.finditer(r'qtyOverlay', content))
print(f"Found {len(matches)} occurrences of qtyOverlay:")
for m in matches:
    idx = m.start()
    print(f"Index {idx}: {content[idx-100:idx+150]}")
    print("-" * 50)
