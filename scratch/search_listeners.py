import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for DOMContentLoaded or load event listeners
for m in re.finditer(r'DOMContentLoaded|window\.onload|document\.ready|\$\(function', content):
    print(f"Match at {m.start()}: {content[m.start()-50:m.start()+250]}")
    print("-" * 50)
