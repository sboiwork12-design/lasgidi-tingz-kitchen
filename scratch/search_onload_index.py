import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    lines_idx = f.readlines()

for idx, line in enumerate(lines_idx):
    if 'loadCartFromStorage' in line:
        print(f"index.html Line {idx+1}: {line.strip()}")

with open('menu.html', 'r', encoding='utf-8') as f:
    lines_menu = f.readlines()

for idx, line in enumerate(lines_menu):
    if 'loadCartFromStorage' in line:
        print(f"menu.html Line {idx+1}: {line.strip()}")
