import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

matches = list(re.finditer(r'function runPageLoadSetup', content))
for m in matches:
    idx = m.start()
    print(content[idx:idx+1500])
