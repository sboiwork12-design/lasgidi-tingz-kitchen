import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("/* ── QUANTITY CONFIRM CLICK ── */")
if idx != -1:
    print(content[idx:idx+1500])
else:
    print("QUANTITY CONFIRM CLICK not found")
