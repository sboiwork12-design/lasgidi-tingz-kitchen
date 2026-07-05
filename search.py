import re

with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'toast-card' in line or 'toast-container' in line:
        print(f"Line {i+1}: {line.strip()}")
