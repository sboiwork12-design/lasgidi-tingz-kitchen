import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'lgJoinBtn\.addEventListener', content))
for m in matches:
    idx = m.start()
    print(content[idx:idx+1500])
