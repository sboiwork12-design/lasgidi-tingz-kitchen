import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for .dcard in <style> or css definitions
for m in re.finditer(r'\.dcard\b', content):
    start = max(0, m.start() - 200)
    end = min(len(content), m.end() + 600)
    print(f"--- MATCH AT {m.start()} ---")
    print(content[start:end])
    print("-" * 40)
