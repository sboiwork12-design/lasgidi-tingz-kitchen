import re
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')

for root, dirs, files in os.walk('.'):
    if 'node_modules' in root or '.git' in root or '.gemini' in root:
        continue
    for file in files:
        if file.endswith(('.html', '.js')):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            if 'JoinMovement' in content or 'movement' in content.lower():
                print(f"Match in {filepath}:")
                for m in re.finditer(r'join.*movement|movement', content, re.IGNORECASE):
                    start = max(0, m.start() - 100)
                    end = min(len(content), m.end() + 150)
                    print(f"  {m.start()}: {content[start:end].strip()}")
                print("-" * 50)
