import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Script tags at the bottom of menu.html:")
for idx in range(len(lines) - 100, len(lines)):
    if idx >= 0:
        print(f"{idx+1}: {lines[idx]}", end='')
