import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for any addEventListener('click' in menu.html
for m in re.finditer(r'\.addEventListener\([\'"]click[\'"]', content):
    start = max(0, m.start() - 200)
    end = min(len(content), m.end() + 300)
    print(f"Match at {m.start()}:")
    print(content[start:end])
    print("-" * 50)
