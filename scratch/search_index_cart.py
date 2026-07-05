import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
print("Occurrences of cartItems in index.html:", len(re.findall(r'cartItems', content)))
print("Occurrences of flyToCart in index.html:", len(re.findall(r'flyToCart', content)))
print("Occurrences of openQtyModal in index.html:", len(re.findall(r'openQtyModal', content)))
