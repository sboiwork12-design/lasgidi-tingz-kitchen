import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

print("isUserAuthenticated in index.html:", "isUserAuthenticated" in content)
print("openAuthModal in index.html:", "openAuthModal" in content)
