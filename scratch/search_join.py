import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for handleJoinMovement or lgJoinBtn or JOIN THE MOVEMENT
idx = 0
while True:
    idx = content.find('Join', idx)
    if idx == -1:
        break
    start = max(0, idx - 100)
    end = min(len(content), idx + 300)
    print(f"Match: {content[start:end]}")
    idx += 1
