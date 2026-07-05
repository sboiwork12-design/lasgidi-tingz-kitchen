import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    index_content = f.read()

with open('menu.html', 'r', encoding='utf-8') as f:
    menu_content = f.read()

import re

def print_fn_calls(name, content, filename):
    print(f"=== {name} occurrences in {filename} ===")
    for m in re.finditer(name, content):
        start = max(0, m.start() - 100)
        end = min(len(content), m.end() + 150)
        print(content[start:end].strip())
        print("-" * 40)

print_fn_calls('openCartDrawer', index_content, 'index.html')
print_fn_calls('openCartDrawer', menu_content, 'menu.html')
