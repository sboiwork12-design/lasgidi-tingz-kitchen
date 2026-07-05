import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("openQtyModal(name, price, desc, cardImg, el);")
if idx != -1:
    print(content[idx-1000:idx+1000])
else:
    print("Not found")
