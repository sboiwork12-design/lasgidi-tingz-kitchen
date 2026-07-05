import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("lgJoinBtn.addEventListener('click'")
if idx != -1:
    print(content[idx:idx+3500])
else:
    print("Not found")
