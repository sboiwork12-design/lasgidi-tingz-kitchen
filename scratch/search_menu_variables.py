import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's search for the start of the script block at index 95715
script_start = 95715
print("Start of script block:")
print(content[script_start:script_start+500])
