import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("=== LISTENER #1 ===")
for i in range(3170, 3260):
    if i < len(lines):
        print(f"{i+1}: {lines[i]}", end='')

print("\n\n=== LISTENER #2 ===")
for i in range(3360, 3430):
    if i < len(lines):
        print(f"{i+1}: {lines[i]}", end='')
