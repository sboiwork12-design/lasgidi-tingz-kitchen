import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# find first 2 occurrences of <div class="dcard
matches = list(re.finditer(r'<div class="dcard', content))
for m in matches[:2]:
    start = m.start()
    print(content[start:start+1200])
    print("="*60)
