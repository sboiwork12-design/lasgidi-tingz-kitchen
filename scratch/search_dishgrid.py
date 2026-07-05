import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for styles defining dishGrid or grid
idx = 0
while True:
    idx = content.find('dishGrid', idx)
    if idx == -1:
        break
    start = max(0, idx - 150)
    end = min(len(content), idx + 350)
    print(f"Match: {content[start:end]}")
    idx += 1
