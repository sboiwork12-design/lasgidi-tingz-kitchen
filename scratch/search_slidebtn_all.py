import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for "slideBtn" in any tag or anywhere
for m in re.finditer(r'slideBtn', content):
    print(f"Match: {content[m.start()-50:m.end()+50]}")
