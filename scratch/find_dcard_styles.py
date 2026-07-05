import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for styles defining dcard
idx = 0
while True:
    idx = content.find('.dcard', idx)
    if idx == -1:
        break
    # print the style block around .dcard
    start = max(0, idx - 100)
    end = min(len(content), idx + 200)
    if '{' in content[idx:idx+150]:
        print(f"Match: {content[idx:idx+150]}")
    idx += 1
