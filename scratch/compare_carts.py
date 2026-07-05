import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    index_content = f.read()

with open('menu.html', 'r', encoding='utf-8') as f:
    menu_content = f.read()

# Let's extract the loadCartFromStorage, updateCartBadge, updateCartDrawerUI functions in both
import re

def print_fn(name, content, filename):
    matches = list(re.finditer(r'function\s+' + name, content))
    print(f"=== {name} in {filename} ===")
    for m in matches:
        start = m.start()
        # Find closing brace of the function roughly by count of brackets
        braces = 0
        end = start
        for idx in range(start, len(content)):
            if content[idx] == '{':
                braces += 1
            elif content[idx] == '}':
                braces -= 1
                if braces == 0 and idx > start + 20:
                    end = idx + 1
                    break
        print(content[start:end])
        print("-" * 40)

print_fn('loadCartFromStorage', index_content, 'index.html')
print_fn('loadCartFromStorage', menu_content, 'menu.html')
print_fn('updateCartBadge', index_content, 'index.html')
print_fn('updateCartBadge', menu_content, 'menu.html')
print_fn('updateCartDrawerUI', index_content, 'index.html')
print_fn('updateCartDrawerUI', menu_content, 'menu.html')
