import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Search for function openQtyModal and check parent structures
matches = list(re.finditer(r'function openQtyModal', content))
for m in matches:
    idx = m.start()
    # print 1500 chars before
    print("--- 1500 chars before function openQtyModal ---")
    print(content[max(0, idx-1500):idx])
    print("=" * 60)
