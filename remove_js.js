const fs = require('fs');
const html = fs.readFileSync('menu.html', 'utf8');

// We'll strip the JS parts that we know relate to the cards.
let newHtml = html.replace(/\/\/ Filters & Sidebar Logic[\s\S]*?\/\/ Initial render/, '// Menu logic removed');
newHtml = newHtml.replace(/\/\/ -- SEARCH & FILTER ENGINE -- \/\/[\s\S]*?\/\/ -- END SEARCH & FILTER ENGINE -- \/\//, '');
newHtml = newHtml.replace(/\/\/ Search and sticky nav logic[\s\S]*?\/\/ Filter Functionality/, '');
newHtml = newHtml.replace(/const cards = \[\.\.\.document\.querySelectorAll\('\.dcard'\)\];[\s\S]*?renderCards\(\);/, '');
newHtml = newHtml.replace(/gsap\.from\('\.dcard', \{[\s\S]*?\}\);/, '');
newHtml = newHtml.replace(/gsap\.from\('\.sticky-menu-nav', \{[\s\S]*?\}\);/, '');

fs.writeFileSync('menu.html', newHtml);
console.log('JS sections cleaned');
