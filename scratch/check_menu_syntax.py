import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Context around line 3366:")
start_line = 3350
end_line = 3385
for idx in range(start_line, end_line):
    if idx < len(lines):
        print(f"{idx+1}: {lines[idx]}", end='')
