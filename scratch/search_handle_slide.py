import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("handleSlideSubmit")
if idx != -1:
    print(content[idx-100:idx+800])
else:
    print("handleSlideSubmit not found")
