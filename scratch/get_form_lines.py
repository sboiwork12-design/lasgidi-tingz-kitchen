with open('index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

start_idx = -1
end_idx = -1
for i, line in enumerate(lines):
    if '/* ── BECOME A LASGIDIAN FORM ── */' in line:
        start_idx = i
    if 'function showToast(' in line:
        end_idx = i + 40 # We want to capture the whole showToast function too

print(f"Start Line: {start_idx + 1}")
print(f"End Line: {end_idx + 1}")
