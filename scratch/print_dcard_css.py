import re
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find '.dcard {' and print the next 500 characters
idx = content.find('.dcard {')
if idx != -1:
    print(content[idx:idx+800])
else:
    print("Not found")
