import urllib.request
import urllib.error

try:
    response = urllib.request.urlopen("http://localhost:3000/menu.html")
    print("Status code:", response.getcode())
    print("Content preview:")
    print(response.read()[:200].decode('utf-8'))
except urllib.error.URLError as e:
    print("URL Error:", e)
except Exception as e:
    print("Error:", e)
