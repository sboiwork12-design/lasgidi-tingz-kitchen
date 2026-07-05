import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find all buttons and links in menu.html
for m in re.finditer(r'<button\b[^>]*>|<a\b[^>]*>', content):
    tag = m.group()
    line_no = content[:m.start()].count('\n') + 1
    print(f"Line {line_no}: {tag}")
