import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# find all <script> start/end indices
for m in re.finditer(r'<script.*?>', content, re.IGNORECASE):
    end_tag = content.find('</script>', m.end())
    if end_tag != -1:
        # print script attributes and length
        script_code = content[m.end():end_tag]
        print(f"Script tag at {m.start()} to {end_tag + 9}, length={len(script_code)}, attrs={content[m.start():m.end()]}")
        # print first 100 chars and last 100 chars
        print(f"  Start: {script_code[:120].strip()}")
        print(f"  End:   {script_code[-120:].strip()}")
        print("-" * 50)
