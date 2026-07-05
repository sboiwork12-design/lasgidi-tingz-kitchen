import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
print("Occurrences of dcard in index.html:", len(re.findall(r'dcard', content)))
print("Occurrences of add-slide in index.html:", len(re.findall(r'add-slide', content)))
