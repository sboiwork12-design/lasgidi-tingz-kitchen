import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find("function openQtyModal")
if idx != -1:
    # Let's search backwards for '<script'
    script_idx = content.rfind("<script", 0, idx)
    print(f"Script tag containing openQtyModal starts at: {script_idx}")
    print(content[script_idx:script_idx+600])
else:
    print("openQtyModal not found")
