import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("lgJoinBtn")
if idx != -1:
    print(f"Found lgJoinBtn in menu.html at {idx}")
    print(content[idx-100:idx+500])
else:
    print("lgJoinBtn not found in menu.html")
