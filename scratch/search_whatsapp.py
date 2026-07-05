import re
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')

for root, dirs, files in os.walk('.'):
    # skip node_modules
    if 'node_modules' in root or '.git' in root or '.gemini' in root:
        continue
    for file in files:
        if file.endswith(('.html', '.js', '.tsx')):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            if 'wa.me' in content or '1234567890' in content:
                print(f"Match found in {filepath}:")
                # find occurrences
                for m in re.finditer(r'wa\.me|1234567890', content):
                    start = max(0, m.start() - 100)
                    end = min(len(content), m.end() + 150)
                    print(f"  Position {m.start()}: {content[start:end].strip()}")
                print("-" * 50)
