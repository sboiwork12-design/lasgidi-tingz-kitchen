import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for '.dish-grid' in <style>
idx = 0
while True:
    idx = content.find('.dish-grid', idx)
    if idx == -1:
        break
    start = max(0, idx - 100)
    end = min(len(content), idx + 350)
    print(f"Match: {content[start:end]}")
    idx += 1
