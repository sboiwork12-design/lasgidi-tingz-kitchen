import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("console.warn('Clipboard API failed, trying fallback:', err);")
if idx != -1:
    print(content[idx:idx+2000])
else:
    print("Not found")
