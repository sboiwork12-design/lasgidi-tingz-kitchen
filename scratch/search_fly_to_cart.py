import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = 0
while True:
    idx = content.find("flyToCart", idx)
    if idx == -1:
        break
    print(f"Match at {idx}: {content[idx-50:idx+150]}")
    idx += len("flyToCart")
