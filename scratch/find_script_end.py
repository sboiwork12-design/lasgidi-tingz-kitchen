with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

script_start = 2250
script_end = -1
for idx in range(script_start, len(lines)):
    if '</script>' in lines[idx]:
        script_end = idx + 1
        break

print(f"Main script starts at line: {script_start}")
print(f"Main script ends at line: {script_end}")
