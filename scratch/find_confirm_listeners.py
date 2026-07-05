with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'qtyConfirmBtn\.addEventListener\(\s*[\'"]click[\'"]', content))
print(f"Found {len(matches)} event listeners on qtyConfirmBtn:")
for i, m in enumerate(matches):
    start = m.start()
    # find the next 800 characters to see what it does
    print(f"\n--- Listener #{i+1} at index {start} ---")
    print(content[start:start+1000])
    print("=" * 60)
