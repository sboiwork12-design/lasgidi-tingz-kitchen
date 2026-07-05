import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

start_str = "/* ── BECOME A LASGIDIAN FORM ── */"
idx_start = content.find(start_str)
if idx_start != -1:
    # Find the end of the section (e.g., search the next footer or script end)
    idx_end = content.find("/* ──", idx_start + len(start_str))
    if idx_end == -1:
        idx_end = idx_start + 4000
    print(content[idx_start:idx_end])
else:
    print("Not found")
