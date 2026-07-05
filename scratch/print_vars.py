import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find where 'const qtyOverlay' is declared
target_idx = -1
for idx, line in enumerate(lines):
    if 'const qtyOverlay =' in line:
        target_idx = idx
        break

if target_idx != -1:
    print(f"Declaration found at line {target_idx+1}:")
    for i in range(max(0, target_idx-25), min(len(lines), target_idx+25)):
        print(f"{i+1}: {lines[i]}", end='')
else:
    print("Not found")
