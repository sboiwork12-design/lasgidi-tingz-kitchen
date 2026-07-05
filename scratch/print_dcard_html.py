import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for '<div class="dcard'
idx = content.find('class="dcard')
if idx != -1:
    print(content[idx-100:idx+1500])
else:
    print("Not found")
