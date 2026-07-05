const fs = require('fs');
let html = fs.readFileSync('menu.html', 'utf8');

if (!html.includes('react-bundle.js')) {
    html = html.replace(/<\/body>/i, '<script src="react-bundle.js"></script>\n</body>');
}
if (!html.includes('menu-root')) {
    // Insert before <footer if it exists, else before the script we just added
    if (html.includes('<footer')) {
        html = html.replace(/(<footer[^>]*>)/i, '<div id="menu-root" class="w-full max-w-7xl mx-auto px-4 py-16"></div>\n');
    } else {
        html = html.replace(/<script src="react-bundle.js">/i, '<div id="menu-root" class="w-full max-w-7xl mx-auto px-4 py-16"></div>\n<script src="react-bundle.js">');
    }
}

fs.writeFileSync('menu.html', html);
console.log('Fixed menu.html');
