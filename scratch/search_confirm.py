import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for qtyConfirmBtn
matches = list(re.finditer(r'qtyConfirmBtn', content))
print(f"Total occurrences of qtyConfirmBtn: {len(matches)}")
for m in matches:
    start = max(0, m.start() - 100)
    end = min(len(content), m.end() + 400)
    print(f"--- Match at {m.start()} ---")
    print(content[start:end])
    print("-" * 60)
