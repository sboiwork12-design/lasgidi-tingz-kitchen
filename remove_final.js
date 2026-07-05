const fs = require('fs');
const html = fs.readFileSync('menu.html', 'utf8');

// The CSS for the menu layout that was added
let newHtml = html.replace(/\/\* =========================================================\s*AIRBNB-STYLE MENU GRID\s*========================================================= \*\/[\s\S]*?\/\* -- Confirmation Modal -- \*\//, '/* -- Confirmation Modal -- */');

// The sticky menu nav CSS
newHtml = newHtml.replace(/\.sticky-menu-nav\s*\{[\s\S]*?pointer-events: none;\s*\}/, '');
newHtml = newHtml.replace(/@media \(min-width: 768px\)\s*\{\s*\.sticky-menu-nav \{ top: 86px; \}\s*\}/, '');
newHtml = newHtml.replace(/@media \(max-width: 767px\)\s*\{\s*\.sticky-menu-nav \{ padding: 16px 20px 8px; \}\s*\}/, '');
newHtml = newHtml.replace(/\.sticky-menu-nav \{ opacity: 1 !important; pointer-events: all !important; \}/, '');

// JS remnants
newHtml = newHtml.replace(/document\.querySelectorAll\('a,button,\.add-slide,\.cc-handle,\.dcard,#navCartBtn'\)/, "document.querySelectorAll('a,button,.add-slide,.cc-handle,#navCartBtn')");
newHtml = newHtml.replace(/const cards = \[\.\.\.document\.querySelectorAll\('\.dcard'\)\];[\s\S]*?renderCards\(\);/g, '');

// Slide button event listener which expects dcard
newHtml = newHtml.replace(/const cardImg = el\.closest\('\.dcard'\)\.querySelector\('\.dcard-img-el'\);[\s\S]*?const desc = el\.parentNode\.querySelector\('\.dcard-desc'\)\.textContent;/g, '');

fs.writeFileSync('menu.html', newHtml);
console.log('Final cleanup applied');
