import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Find handleSlideSubmit
matches = list(re.finditer(r'function handleSlideSubmit', content))
for m in matches:
    start = m.start()
    print(content[start:start+1800])
    print("="*60)
