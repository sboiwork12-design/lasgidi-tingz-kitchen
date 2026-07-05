import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'lgJoinBtn', content))
print(f"Total occurrences of lgJoinBtn: {len(matches)}")
for idx, m in enumerate(matches):
    # Find the line number of this match
    line_num = content[:m.start()].count('\n') + 1
    print(f"Occurrence #{idx+1} at index {m.start()} (Line {line_num}):")
    # print context (10 lines before, 25 lines after)
    lines = content.split('\n')
    start_print = max(0, line_num - 11)
    end_print = min(len(lines), line_num + 35)
    for l in range(start_print, end_print):
        if l < len(lines):
            print(f"  {l+1}: {lines[l]}")
    print("-" * 60)
