import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for idx, line in enumerate(lines):
    if 'whatsappUrl' in line:
        print(f"Line {idx+1}: {line.strip()}")
        # print context
        for j in range(-4, 5):
            print(f"  {idx+1+j}: {lines[idx+j]}", end='')
        print("-" * 50)
