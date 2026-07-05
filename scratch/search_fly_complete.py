with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = list(re.finditer(r'function flyToCartGsap', content))
for m in matches:
    start = m.start()
    print(content[start:start+1800])
