const fs = require('fs');
const html = fs.readFileSync('menu.html', 'utf8');
let newHtml = html.replace(/<div class="menu-sidebar" id="menuSidebar">[\s\S]*?<\/div>/, '');
newHtml = newHtml.replace(/<nav class="sticky-menu-nav" id="menuNav">[\s\S]*?<\/nav>/, '');
newHtml = newHtml.replace(/<section class="menu-section" id="menuMain">[\s\S]*?<\/section>/, '');
// remove the Explore Menu button as well
newHtml = newHtml.replace(/<button class="scroll-down-btn"[^>]*>Explore Menu[^<]*<\/button>/, '');

fs.writeFileSync('menu.html', newHtml);
console.log('HTML sections removed');
