import re

targets = [
    "Asun Pasta",
    "Asun Party Tray",
    "Asun Tray - Party",
    "Tropical Zobo 2L",
    "Refreshed Zobo - 2L",
    "Asun Tray - Small",
    "Tropical Zobo 4L",
    "Refreshed Zobo - 4L"
]

menu_path = r"C:\Users\sboiworks\Downloads\New folder\menu.html"

with open(menu_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    for target in targets:
        if target.lower() in line.lower():
            print(f"Line {i+1}: MATCH '{target}' in line: {line.strip()}")
