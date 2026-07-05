import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the form wrapper for the join movement form
for i in range(1510, 1575):
    if i < len(lines):
        print(f"{i+1}: {lines[i]}", end='')
