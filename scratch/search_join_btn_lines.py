import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for idx, line in enumerate(lines):
    if 'lgJoinBtn' in line:
        print(f"Line {idx+1}: {line.strip()}")
        # print context around the first one
        for j in range(-15, 35):
            if idx + j >= 0 and idx + j < len(lines):
                print(f"  {idx+1+j}: {lines[idx+j]}", end='')
        print("-" * 50)
        break
