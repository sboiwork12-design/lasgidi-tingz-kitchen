with open('index.html', 'r', encoding='utf-8') as f:
    i_content = f.read()
with open('menu.html', 'r', encoding='utf-8') as f:
    m_content = f.read()

print("faqWrap in index.html:", "faqWrap" in i_content)
print("faqWrap in menu.html:", "faqWrap" in m_content)
