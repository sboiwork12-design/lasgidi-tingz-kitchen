import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find all buttons and links in index.html
for m in re.finditer(r'<button\b[^>]*>|<a\b[^>]*>', content):
    tag = m.group()
    # Print the tag and the line number
    line_no = content[:m.start()].count('\n') + 1
    print(f"Line {line_no}: {tag}")
