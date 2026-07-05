import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("qtyConfirmBtn.addEventListener('click'")
if idx != -1:
    print(content[idx:idx+4000])
else:
    print("Not found")
