import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

print(content[111500:112100])
