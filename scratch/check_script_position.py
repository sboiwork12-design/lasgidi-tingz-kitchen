with open('menu.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

script_start_line = -1
qty_overlay_line = -1

for idx, line in enumerate(lines):
    if '<script>' in line and script_start_line == -1 and idx > 1000:
        script_start_line = idx + 1
    if 'id="qtyOverlay"' in line:
        qty_overlay_line = idx + 1

print(f"Main script starts at line: {script_start_line}")
print(f"qtyOverlay element is at line: {qty_overlay_line}")
