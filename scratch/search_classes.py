import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

for m in re.finditer(r'\.classList\.(add|remove)\([\'"](completed|loading|success)[\'"]\)', content):
    start = max(0, m.start() - 200)
    end = min(len(content), m.end() + 300)
    print(f"--- MATCH AT {m.start()} ---")
    print(content[start:end])
    print("-" * 40)
