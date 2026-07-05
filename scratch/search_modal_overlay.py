import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    index_content = f.read()

with open('menu.html', 'r', encoding='utf-8') as f:
    menu_content = f.read()

print("modalOverlay in index.html:", "modalOverlay" in index_content)
print("modalOverlay in menu.html:", "modalOverlay" in menu_content)
