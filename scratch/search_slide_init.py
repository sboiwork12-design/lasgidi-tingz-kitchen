import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for slide initialization code
matches = list(re.finditer(r'slide|add-slide', content, re.IGNORECASE))
print(f"Total occurrences of 'slide' or 'add-slide': {len(matches)}")

# Let's search specifically inside <script> tags for slide button initialization
for m in re.finditer(r'\.add-slide', content):
    start = max(0, m.start() - 200)
    end = min(len(content), m.end() + 800)
    print(f"--- Match at {m.start()} ---")
    print(content[start:end])
    print("-" * 60)
