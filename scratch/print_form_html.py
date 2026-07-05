import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('Become a Lasgidian')
if idx != -1:
    print(content[idx-100:idx+2500])
else:
    print("Not found")
